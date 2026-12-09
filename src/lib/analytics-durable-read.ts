/**
 * Read side of the durable analytics counters written by analytics-durable.ts.
 * Aggregates only (no per-visitor data). Nothing on the site ranks or orders products
 * from this; it only feeds /stats.
 */

/**
 * Redis key holding the first UTC day with production data (collection started mid-day,
 * so that day is partial). Set once by the reader; days before it were never tracked.
 */
export const START_KEY = "a:start";

/** First UTC day with click locations and first-tap counts (T1/T2); earlier days were never tracked. */
export const DETAIL_START_KEY = "a:start:detail";

/** Placements written by our own QA requests, not visitors. */
const TEST_PLACEMENT = /^(redis_check|qa|qa-check|qa_check)( ·|$)/;

const COUPON_EVENTS = [
  "coupon_hero_signup_click",
  "coupon_sticky_signup_click",
  "coupon_mid_signup_click",
  "coupon_proof_signup_click",
];

export type DayStatus = "no-data" | "partial-start" | "today" | "complete";

export type DurableDay = {
  date: string;
  status: DayStatus;
  pageViews: number;
  buyClicks: number;
  qcClicks: number;
  registerClicks: number;
  couponClicks: number;
  sessions: number;
  /** Status of click locations and first-tap counts on this day; "no-data" means not tracked yet. */
  clickDetail: DayStatus;
  /** First buy/QC taps per product per tab session (browser-session de-duplication, not unique visitors); null when not tracked. */
  buyFirst: number | null;
  qcFirst: number | null;
  /** Raw counts per event name (aggregates), for checking volume and Redis cost. */
  events: Record<string, number>;
};

export type DurableSummary = {
  configured: true;
  /** First tracked UTC day, or null before any event reached Redis. */
  trackingSince: string | null;
  /** First day with click locations and first-tap counts, or null before any. */
  clickDetailSince: string | null;
  days: DurableDay[];
  /** buyFirst/qcFirst: first tap per product per tab session, summed over tracked days only. */
  topProducts: {
    id: string;
    name: string;
    brand: string;
    buyClicks: number;
    qcClicks: number;
    buyFirst: number;
    qcFirst: number;
  }[];
  /** Buy and QC clicks by where they happened, over tracked days only (see clickDetailSince). */
  clickLocations: { location: string; buy: number; qc: number }[];
  placements: { location: string; impressions: number; clicks: number; ctr: number }[];
};

type Hash = Record<string, number>;

function toHash(flat: unknown): Hash {
  const hash: Hash = {};
  if (!Array.isArray(flat)) return hash;
  for (let i = 0; i + 1 < flat.length; i += 2) hash[String(flat[i])] = Number(flat[i + 1]) || 0;
  return hash;
}

function add(target: Hash, source: Hash) {
  for (const [key, value] of Object.entries(source)) target[key] = (target[key] ?? 0) + value;
}

export function lastDays(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getTime() - (count - 1 - i) * 86_400_000);
    return d.toISOString().slice(0, 10);
  });
}

function dayStatus(date: string, today: string, start: string | null): DayStatus {
  if (!start || date < start) return "no-data";
  if (date === today) return "today";
  if (date === start) return "partial-start";
  return "complete";
}

/** First day in the window whose event hash has any count: the activation day when unset. */
export function firstDayWithData(days: string[], results: unknown[]): string | null {
  const i = days.findIndex((_, d) => Object.values(toHash(results[d * PER_DAY.length])).some((n) => n > 0));
  return i === -1 ? null : days[i];
}

const PER_DAY = ["ev", "buy", "qc", "place:clicks", "place:impr", "sid", "loc", "buy1", "qc1"] as const;

/** First day in the window with any click location: the T1/T2 activation day when unset. */
export function firstDayWithDetail(days: string[], results: unknown[]): string | null {
  const i = days.findIndex((_, d) => Object.keys(toHash(results[d * PER_DAY.length + 6])).length > 0);
  return i === -1 ? null : days[i];
}

/** Redis commands for the last `days.length` days, in a fixed order. */
export function summaryCommands(days: string[]): string[][] {
  return days.flatMap((day) =>
    PER_DAY.map((suffix) =>
      suffix === "sid" ? ["PFCOUNT", `a:d:${day}:sid`] : ["HGETALL", `a:d:${day}:${suffix}`]
    )
  );
}

/** Turns pipeline results (same order as summaryCommands) into the dashboard summary. */
export function buildSummary(
  days: string[],
  results: unknown[],
  names: Record<string, string | null>,
  today: string,
  start: string | null,
  detailStart: string | null = null
): DurableSummary {
  const buy: Hash = {};
  const qc: Hash = {};
  const clicks: Hash = {};
  const impressions: Hash = {};
  const loc: Hash = {};
  const buyFirst: Hash = {};
  const qcFirst: Hash = {};
  const dayRows = days.map((date, i) => {
    const at = (j: number) => results[i * PER_DAY.length + j];
    const ev = toHash(at(0));
    add(buy, toHash(at(1)));
    add(qc, toHash(at(2)));
    add(clicks, toHash(at(3)));
    add(impressions, toHash(at(4)));
    const clickDetail = dayStatus(date, today, detailStart);
    const tracked = clickDetail !== "no-data";
    const dayBuyFirst = toHash(at(7));
    const dayQcFirst = toHash(at(8));
    if (tracked) {
      add(loc, toHash(at(6)));
      add(buyFirst, dayBuyFirst);
      add(qcFirst, dayQcFirst);
    }
    const sum = (h: Hash) => Object.values(h).reduce((a, b) => a + b, 0);
    return {
      date,
      status: dayStatus(date, today, start),
      pageViews: ev.page_view ?? 0,
      buyClicks: ev.buy_click ?? 0,
      qcClicks: ev.qc_click ?? 0,
      registerClicks: ev.register_click ?? 0,
      couponClicks: COUPON_EVENTS.reduce((sum, e) => sum + (ev[e] ?? 0), 0),
      sessions: Number(at(5)) || 0,
      clickDetail,
      buyFirst: tracked ? sum(dayBuyFirst) : null,
      qcFirst: tracked ? sum(dayQcFirst) : null,
      events: ev,
    };
  });

  const productIds = [...new Set([...Object.keys(buy), ...Object.keys(qc)])];
  const topProducts = productIds
    .map((id) => {
      const [name, brand] = (names[id] ?? "").split("|");
      return {
        id,
        name: name || id,
        brand: brand ?? "",
        buyClicks: buy[id] ?? 0,
        qcClicks: qc[id] ?? 0,
        buyFirst: buyFirst[id] ?? 0,
        qcFirst: qcFirst[id] ?? 0,
      };
    })
    .sort((a, b) => b.buyClicks + b.qcClicks - (a.buyClicks + a.qcClicks) || a.id.localeCompare(b.id))
    .slice(0, 10);

  const placements = [...new Set([...Object.keys(clicks), ...Object.keys(impressions)])]
    .filter((location) => !TEST_PLACEMENT.test(location))
    .map((location) => {
      const impr = impressions[location] ?? 0;
      const clk = clicks[location] ?? 0;
      return { location, impressions: impr, clicks: clk, ctr: impr ? Math.round((clk / impr) * 1000) / 10 : 0 };
    })
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
    .slice(0, 12);

  const byLocation: Record<string, { location: string; buy: number; qc: number }> = {};
  for (const [key, count] of Object.entries(loc)) {
    const [kind, ...rest] = key.split(":");
    const location = rest.join(":");
    const row = (byLocation[location] ??= { location, buy: 0, qc: 0 });
    if (kind === "buy") row.buy += count;
    else if (kind === "qc") row.qc += count;
  }
  const clickLocations = Object.values(byLocation).sort(
    (a, b) => b.buy + b.qc - (a.buy + a.qc) || a.location.localeCompare(b.location)
  );

  return {
    configured: true,
    trackingSince: start,
    clickDetailSince: detailStart,
    days: dayRows,
    topProducts,
    clickLocations,
    placements,
  };
}

async function pipeline(url: string, token: string, commands: string[][]): Promise<unknown[]> {
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis status ${res.status}`);
  const rows = (await res.json()) as { result?: unknown }[];
  return rows.map((row) => row.result);
}

/** Last 7 UTC days from Redis, or { configured: false } when Upstash isn't connected. */
export async function readDurableSummary(): Promise<DurableSummary | { configured: false }> {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return { configured: false };
  const days = lastDays(7);
  const today = days[days.length - 1];
  const [stored, storedDetail, ...results] = await pipeline(url, token, [
    ["GET", START_KEY],
    ["GET", DETAIL_START_KEY],
    ...summaryCommands(days),
  ]);
  let start = typeof stored === "string" ? stored : null;
  if (!start) {
    // First read after activation: remember the first day with events. NX keeps the earliest.
    start = firstDayWithData(days, results);
    if (start) await pipeline(url, token, [["SET", START_KEY, start, "NX"]]);
  }
  let detailStart = typeof storedDetail === "string" ? storedDetail : null;
  if (!detailStart) {
    detailStart = firstDayWithDetail(days, results);
    if (detailStart) await pipeline(url, token, [["SET", DETAIL_START_KEY, detailStart, "NX"]]);
  }
  const draft = buildSummary(days, results, {}, today, start, detailStart);
  const ids = draft.topProducts.map((p) => p.id);
  const nameRows = ids.length ? await pipeline(url, token, [["HMGET", "a:prod", ...ids]]) : [];
  const values = Array.isArray(nameRows[0]) ? (nameRows[0] as (string | null)[]) : [];
  const names = Object.fromEntries(ids.map((id, i) => [id, values[i] ?? null]));
  return buildSummary(days, results, names, today, start, detailStart);
}
