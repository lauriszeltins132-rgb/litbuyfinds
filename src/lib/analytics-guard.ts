import productsData from "@/data/products.json";
import { extractBrand } from "./brands";
import { spreadsheetMobileExtras } from "./spreadsheet-mobile-order";

/**
 * Server-side checks for first-party analytics events, so counters (and the Redis bill)
 * reflect real visitors on this site and real catalog products.
 */

// Crawlers, headless browsers and HTTP clients. Rendering crawlers run our JS and would
// otherwise send page_view / register_impression beacons.
const BOT_UA =
  /\bbot\b|bot[\/;]|telegrambot|googleother|google-inspectiontool|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|gtmetrix|python|curl|wget|go-http|java\/|okhttp|axios|node-fetch|undici|httpclient|scrapy|phantom|puppeteer|playwright|selenium|facebookexternalhit|bingpreview|mediapartners/i;

function hostOf(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

/**
 * True when the event comes from a browser page on this same host (sendBeacon and
 * same-origin fetch send Origin; Referer is the fallback) and not from a known bot.
 * Comparing with the request's own host works on production, previews and localhost.
 */
export function isTrustedEventSource(headers: Headers, requestUrl: string): boolean {
  const ua = headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) return false;
  const self = hostOf(requestUrl);
  const source = hostOf(headers.get("origin")) ?? hostOf(headers.get("referer"));
  return Boolean(self && source === self);
}

// Catalog plus Mobile-tab products (some live only there, some under an "m" id).
const PRODUCT_NAMES = new Map(
  [...(productsData as { id: string; product_name: string }[]), ...spreadsheetMobileExtras()].map(
    (p) => [p.id, p.product_name]
  )
);

/**
 * Product fields for an event, taken from the catalog rather than the client: unknown ids
 * are dropped (no unbounded Redis hash fields), and the name/brand shown on /stats cannot
 * be set by a request.
 */
export function resolveEventProduct(
  productId: string | undefined
): { productId?: string; productName?: string; brand?: string } {
  const name = productId ? PRODUCT_NAMES.get(productId) : undefined;
  if (!productId || !name) return {};
  return { productId, productName: name, brand: extractBrand(name) ?? undefined };
}
