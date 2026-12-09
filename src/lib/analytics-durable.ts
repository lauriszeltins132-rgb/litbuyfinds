import { couponPlacement, type EventBody } from "./analytics-store";

/**
 * Durable event counters in Upstash Redis (Vercel Marketplace), written next to the
 * in-memory store. Write-only for now: nothing on the site reads these keys yet, so
 * product ordering and /stats are unchanged. Without the env vars this is a no-op.
 */
/** country: ISO 3166-1 alpha-2 from Vercel's x-vercel-ip-country, set server-side only (never from the body). */
export type DurableEventBody = EventBody & { sessionId?: string; first?: boolean; country?: string };

const DAY_TTL_SECONDS = 400 * 24 * 60 * 60;

/** Buy/QC click locations the site sends; anything else is stored as "other" (bounded hash). */
const CLICK_LOCATIONS = new Set([
  "product_page",
  "product_sticky",
  "product_card",
  "product_modal",
  "daily_drop",
  "agent_modal",
  "spreadsheet_sheet",
]);

const TOTAL_FIELD: Partial<Record<EventBody["event"], string>> = {
  page_view: "pageViews",
  product_view: "productViews",
  register_impression: "registerImpressions",
  register_click: "registerClicks",
  buy_click: "buyClicks",
  qc_click: "qcClicks",
  discord_click: "discordClicks",
  telegram_click: "telegramClicks",
};

/** Same placement rules as recordEvent in analytics-store.ts. */
function placementFor(body: EventBody): { key: string; kind: "impr" | "clicks" } | null {
  switch (body.event) {
    case "register_impression":
    case "popup_impression":
      return body.location ? { key: body.location, kind: "impr" } : null;
    case "register_click":
      return body.location ? { key: body.location, kind: "clicks" } : null;
    case "popup_close":
      return body.location ? { key: `${body.location}_close`, kind: "clicks" } : null;
    case "coupon_page_view":
      return { key: couponPlacement(body), kind: "impr" };
    case "coupon_hero_signup_click":
    case "coupon_sticky_signup_click":
    case "coupon_mid_signup_click":
    case "coupon_proof_signup_click":
      return { key: couponPlacement(body), kind: "clicks" };
    default:
      return null;
  }
}

/** Redis commands for one event. Pure, so it can be unit-tested. */
export function eventToCommands(body: DurableEventBody, now = new Date()): string[][] {
  const day = now.toISOString().slice(0, 10);
  const d = (suffix: string) => `a:d:${day}:${suffix}`;
  const commands: string[][] = [];
  const dailyKeys = new Set<string>();
  const daily = (cmd: string, key: string, ...args: string[]) => {
    commands.push([cmd, key, ...args]);
    dailyKeys.add(key);
  };

  const total = TOTAL_FIELD[body.event];
  if (total) commands.push(["HINCRBY", "a:total", total, "1"]);
  daily("HINCRBY", d("ev"), body.event, "1");

  if ((body.event === "buy_click" || body.event === "qc_click") && body.productId) {
    const kind = body.event === "buy_click" ? "buy" : "qc";
    daily("HINCRBY", d(kind), body.productId, "1");
    if (body.productName) {
      commands.push(["HSETNX", "a:prod", body.productId, `${body.productName}|${body.brand ?? ""}`]);
    }
    if (body.brand) daily("HINCRBY", d("brand"), body.brand, "1");
    // Where the click happened (product page, sticky bar, card, spreadsheet, agent picker).
    const where = body.location && CLICK_LOCATIONS.has(body.location) ? body.location : "other";
    daily("HINCRBY", d("loc"), `${kind}:${where}`, "1");
    // First tap on this product in the visitor's tab session: the de-duplicated signal.
    if (body.first) daily("HINCRBY", d(`${kind}1`), body.productId, "1");
  }

  const placement = placementFor(body);
  if (placement) daily("HINCRBY", d(`place:${placement.kind}`), placement.key, "1");

  // Counts per country and event; no IP is stored. Bounded: ~250 countries × the event allow-list.
  if (body.country && /^[A-Z]{2}$/.test(body.country)) daily("HINCRBY", d("country"), `${body.event}:${body.country}`, "1");

  if (body.sessionId) daily("PFADD", d("sid"), body.sessionId);

  for (const key of dailyKeys) commands.push(["EXPIRE", key, String(DAY_TTL_SECONDS)]);
  return commands;
}

/** Sends the event's commands in one pipeline request. Never throws. */
export async function persistEvent(body: DurableEventBody): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(eventToCommands(body)),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) console.warn("[analytics-durable] redis status", res.status);
  } catch (error) {
    console.warn("[analytics-durable] redis write failed", (error as Error).name);
  }
}
