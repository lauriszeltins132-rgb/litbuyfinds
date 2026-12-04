import { readDurableSummary } from "@/lib/analytics-durable-read";
import {
  checkRouteRateLimit,
  getClientKeyFromRequest,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { logSecurityEvent } from "@/lib/security/log";

export const dynamic = "force-dynamic";

// Query strings bypass the CDN cache, so each instance also reuses its last Redis read
// for a minute: at most one 43-command read per instance per minute.
const MEMO_MS = 60_000;
let memo: { at: number; summary: Awaited<ReturnType<typeof readDurableSummary>> } | null = null;

/**
 * Last-7-day aggregates from the durable Redis counters, for /stats.
 * Same access model as /api/analytics/summary: public, rate-limited, aggregates only.
 */
export async function GET(request: Request) {
  const limit = checkRouteRateLimit(
    "analytics-durable",
    getClientKeyFromRequest(request),
    { max: 30, windowMs: 60_000 }
  );
  if (!limit.ok) {
    logSecurityEvent("rate_limited", { route: "analytics/durable" });
    return rateLimitResponse(limit.retryAfterSec);
  }

  try {
    if (!memo || Date.now() - memo.at > MEMO_MS) {
      memo = { at: Date.now(), summary: await readDurableSummary() };
    }
    const summary = memo.summary;
    return Response.json(summary, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return Response.json({ configured: true, error: "unavailable" }, { status: 503 });
  }
}
