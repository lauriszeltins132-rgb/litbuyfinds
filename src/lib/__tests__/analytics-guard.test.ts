import assert from "node:assert/strict";
import test from "node:test";
import { isTrustedEventSource, resolveEventProduct } from "../analytics-guard";
import { spreadsheetMobileExtras } from "../spreadsheet-mobile-order";

const URL_ = "https://litbuyfinds.io/api/analytics/event";
const CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const h = (init: Record<string, string>) => new Headers(init);

test("event source: same-origin browser accepted; bots, other sites and bare clients rejected", () => {
  assert.equal(isTrustedEventSource(h({ "user-agent": CHROME, origin: "https://litbuyfinds.io" }), URL_), true);
  assert.equal(isTrustedEventSource(h({ "user-agent": CHROME, referer: "https://litbuyfinds.io/brands/nike" }), URL_), true);
  assert.equal(isTrustedEventSource(h({ "user-agent": CHROME, origin: "https://evil.example" }), URL_), false);
  assert.equal(isTrustedEventSource(h({ "user-agent": CHROME }), URL_), false);
  assert.equal(isTrustedEventSource(h({ origin: "https://litbuyfinds.io" }), URL_), false);
  for (const bot of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0)",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0 Safari/537.36",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
    "curl/8.4.0",
  ]) {
    assert.equal(isTrustedEventSource(h({ "user-agent": bot, origin: "https://litbuyfinds.io" }), URL_), false, bot);
  }
  // Phone model names containing "bot" are not bots.
  const cubot = "Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36";
  assert.equal(isTrustedEventSource(h({ "user-agent": cubot, origin: "https://litbuyfinds.io" }), URL_), true);
});

test("event product: catalog name and brand, unknown ids dropped", () => {
  assert.deepEqual(resolveEventProduct("81"), { productId: "81", productName: "Nike Air Max Plus", brand: "Nike" });
  assert.deepEqual(resolveEventProduct("999999"), {});
  // Mobile-tab products, including ids moved to the "m" namespace, keep their attribution.
  for (const p of spreadsheetMobileExtras()) {
    assert.equal(resolveEventProduct(p.id).productName, p.product_name, p.id);
  }
  assert.deepEqual(resolveEventProduct(undefined), {});
});
