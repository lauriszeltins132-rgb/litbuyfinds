/**
 * Dead-image detection that tells "this image is gone" apart from "we could not check".
 *
 * Only a 404/410 answer confirms an image is dead. Timeouts, network errors, throttling
 * (403/408/420/429), server errors (5xx) and non-image 200 answers (captcha/block pages)
 * are "unknown": the URL keeps its last-known status from the previous manifest.
 * A run with too many unknowns, or a sudden mass of confirmed deaths, keeps the whole
 * previous manifest, so a flaky build can never hide most of the catalog.
 */

export const LIMITS = {
  /** More unknown answers than this share of probed URLs → the run is unreliable. */
  maxUnknownRate: 0.1,
  /** More newly confirmed dead URLs than this (count or share of probed) → suspicious. */
  maxNewDeadCount: 25,
  maxNewDeadRate: 0.02,
  /** Final manifest above this share of probed URLs → fail the build (never publish it). */
  maxFinalDeadRate: 0.1,
};

/** "ok" | "dead" | "unknown" for an HTTP answer. */
export function classifyResponse(status, contentType) {
  if (status === 404 || status === 410) return "dead";
  if (status >= 200 && status < 300) {
    // Hosts answer throttled clients with 200 HTML (captcha / block pages): not proof of death.
    return !contentType || contentType.startsWith("image/") ? "ok" : "unknown";
  }
  return "unknown";
}

export async function probe(url, { timeoutMs = 12_000, fetchImpl = fetch } = {}) {
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "LitBuyFinds-DeadImageProbe/1.0", Range: "bytes=0-1023" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const result = classifyResponse(res.status, res.headers.get("content-type") ?? "");
    res.body?.cancel().catch(() => {});
    return result;
  } catch {
    return "unknown"; // timeout, DNS, connection refused/reset
  }
}

async function mapPool(items, limit, fn) {
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const i = index++;
      await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}

/**
 * Probes every URL; unknowns get one slower retry pass (throttling often clears).
 * Returns Map<url, "ok" | "dead" | "unknown">.
 */
export async function probeAll(urls, { concurrency = 12, retryConcurrency = 4, retryDelayMs = 2_000, timeoutMs, fetchImpl, onProgress } = {}) {
  const results = new Map();
  let checked = 0;
  await mapPool(urls, concurrency, async (url) => {
    results.set(url, await probe(url, { timeoutMs, fetchImpl }));
    if (++checked % 200 === 0) onProgress?.(checked, urls.length, results);
  });
  const retry = urls.filter((url) => results.get(url) === "unknown");
  if (retry.length) {
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    await mapPool(retry, retryConcurrency, async (url) => {
      results.set(url, await probe(url, { timeoutMs, fetchImpl }));
    });
  }
  return results;
}

/**
 * Builds the next manifest from probe results and the previous (last-known-good) manifest.
 * Returns { urls, candidateUrls, status: "applied" | "kept-previous", reasons, stats, failBuild }.
 * candidateUrls is the per-URL result before the run-level check (used by the manual override).
 */
export function decideManifest(urls, results, previousDead, limits = LIMITS) {
  const previous = new Set(previousDead);
  const counts = { ok: 0, dead: 0, unknown: 0 };
  const next = [];
  let newlyDead = 0;
  for (const url of urls) {
    const result = results.get(url) ?? "unknown";
    counts[result]++;
    const dead = result === "dead" || (result === "unknown" && previous.has(url));
    if (dead) next.push(url);
    if (result === "dead" && !previous.has(url)) newlyDead++;
  }
  const probed = urls.length;
  const stats = { probed, ...counts, newlyDead, previousDead: previous.size };
  const reasons = [];
  if (probed && counts.unknown / probed > limits.maxUnknownRate) {
    reasons.push(`${counts.unknown}/${probed} URLs could not be checked (timeouts, throttling, network errors)`);
  }
  if (newlyDead > Math.max(limits.maxNewDeadCount, limits.maxNewDeadRate * probed)) {
    reasons.push(`${newlyDead} newly dead URLs in one run (limit ${Math.max(limits.maxNewDeadCount, Math.floor(limits.maxNewDeadRate * probed))})`);
  }
  // Keep only previous entries that are still catalog URLs (removed products drop out).
  const keptPrevious = urls.filter((url) => previous.has(url));
  const finalUrls = reasons.length ? keptPrevious : next;
  const failBuild = probed > 0 && finalUrls.length / probed > limits.maxFinalDeadRate;
  return { urls: finalUrls, candidateUrls: next, status: reasons.length ? "kept-previous" : "applied", reasons, stats, failBuild };
}
