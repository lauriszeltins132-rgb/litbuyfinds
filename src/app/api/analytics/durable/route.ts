import { readDurableSummary } from "@/lib/analytics-durable-read";
import {
  checkRouteRateLimit,
  getClientKeyFromRequest,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { logSecurityEvent } from "@/lib/security/log";

export const dynamic = "force-dynamic";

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
    const summary = await readDurableSummary();
    return Response.json(summary, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return Response.json({ configured: true, error: "unavailable" }, { status: 503 });
  }
}
