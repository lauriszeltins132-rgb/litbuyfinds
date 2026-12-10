import assert from "node:assert/strict";
import test from "node:test";

// Minimal browser stand-ins: record what goes to Vercel (window.va), to our API, and to storage.
const vendor: { name: string; data?: Record<string, unknown> }[] = [];
const api: Record<string, unknown>[] = [];
const stored: string[] = [];
const storage = { getItem: () => null, setItem: (k: string) => void stored.push(k), removeItem() {} };
Object.assign(globalThis, {
  window: {
    va: (_: string, e: { name: string; data?: Record<string, unknown> }) => void vendor.push(e),
    location: { pathname: "/litbuy-coupons" },
    matchMedia: () => ({ matches: true }),
  },
  sessionStorage: storage,
  localStorage: storage,
});
Object.defineProperty(globalThis, "navigator", {
  value: { sendBeacon: (_: string, blob: Blob) => (void blob.text().then((t) => api.push(JSON.parse(t))), true) },
  configurable: true,
});

test("group C tracking keys stay in memory and the session id never reaches Vercel Analytics", async () => {
  const { trackRegisterImpression, trackPopupImpression, trackProductContext, getMobilePopupCtaVariant } =
    await import("../analytics-events");
  const { trackCouponFunnel } = await import("../coupon-funnel");
  const product = { id: "p1", product_name: "Nike Dunk", category: "shoes" } as never;

  trackRegisterImpression("header");
  trackRegisterImpression("header");
  trackPopupImpression("coupon_popup", "browsing");
  trackPopupImpression("coupon_popup", "browsing");
  trackProductContext("buy_click", product, "card");
  trackProductContext("buy_click", product, "card");
  const variant = getMobilePopupCtaVariant();
  trackCouponFunnel("coupon_page_view", "litbuy_coupons");
  trackCouponFunnel("coupon_hero_signup_click", "litbuy_coupons_offer");
  await new Promise((r) => setTimeout(r, 20));

  assert.deepEqual(stored, [], "nothing written to browser storage");
  assert.equal(vendor.filter((e) => e.name === "register_impression").length, 1);
  assert.equal(vendor.filter((e) => e.name === "popup_impression").length, 1);
  assert.deepEqual(vendor.filter((e) => e.name === "buy_click").map((e) => e.data?.first), [true, undefined]);
  assert.equal(getMobilePopupCtaVariant(), variant, "variant fixed within the page load");

  const funnelVendor = vendor.filter((e) => e.name.startsWith("coupon_"));
  assert.equal(funnelVendor.length, 2);
  assert.ok(funnelVendor.every((e) => !("sessionId" in (e.data ?? {}))), "no sessionId sent to Vercel");
  const funnelApi = api.filter((e) => String(e.event).startsWith("coupon_"));
  assert.equal(funnelApi.length, 2);
  assert.ok(typeof funnelApi[0].sessionId === "string" && funnelApi[0].sessionId === funnelApi[1].sessionId);
});
