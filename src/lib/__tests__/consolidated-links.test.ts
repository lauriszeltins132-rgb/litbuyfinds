import assert from "node:assert/strict";
import test from "node:test";
import { consolidateLinks, consolidatedPath } from "../consolidated-links";
import { AGENT_COUPON_LANDING_PAGES } from "../agent-coupon-landing-pages";

test("consolidateLinks: retargets redirected pages without self-links or repeats; other links untouched", () => {
  const links = [
    { href: "/boonbuy-coupons", label: "hub" },
    { href: "/best-boonbuy-coupons", label: "best" },
    { href: "/boonbuy-spreadsheet-2026", label: "sheet 2026" },
    { href: "/best-boonbuy-spreadsheet", label: "best sheet" },
    { href: "/boonbuy-finds", label: "finds" },
    { href: "/boonbuy-finds", label: "finds again" },
    { href: "/boonbuy-coupon-code", label: "self, kept as before" },
  ];
  assert.deepEqual(consolidateLinks(links, "/boonbuy-coupon-code"), [
    { href: "/boonbuy-spreadsheet", label: "sheet 2026" },
    { href: "/boonbuy-finds", label: "finds" },
    { href: "/boonbuy-finds", label: "finds again" },
    { href: "/boonbuy-coupon-code", label: "self, kept as before" },
  ]);
  assert.deepEqual(consolidateLinks([{ href: "/boonbuy-coupons", label: "x" }], "/kakobuy-coupons"), [
    { href: "/boonbuy-coupon-code", label: "x" },
  ]);
});

test("live coupon pages never link to a redirected BoonBuy page", () => {
  const retired = /^\/(best-boonbuy-coupons|boonbuy-coupons(-2026)?|boonbuy-spreadsheet-2026|best-boonbuy-spreadsheet)$/;
  for (const [slug, page] of Object.entries(AGENT_COUPON_LANDING_PAGES)) {
    if (retired.test(`/${slug}`)) continue;
    const hrefs = [
      ...page.footerLinks,
      ...page.relatedDeals,
      ...(page.sections ?? []).flatMap((section) => section.links ?? []),
    ].map((link) => link.href);
    assert.deepEqual(hrefs.filter((href) => retired.test(href)), [], slug);
  }
});

test("consolidatedPath: redirect target for retired paths, unchanged otherwise", () => {
  assert.equal(consolidatedPath("/boonbuy-coupons"), "/boonbuy-coupon-code");
  assert.equal(consolidatedPath("/hipobuy-coupons"), "/hipobuy-coupons");
});

test("Phase 3: the 36 coupon/Telegram/Discord look-alike pages redirect to one page per topic, without chains", async () => {
  const { default: redirects } = await import("@/data/consolidated-page-redirects.json");
  const map = new Map(redirects.map((r) => [r.source, r.destination]));
  const phase3: Record<string, string> = {
    "/litbuy-coupon-code": "/litbuy-coupons",
    "/telegram": "/telegram-litbuy",
    "/litbuy-discord": "/discord-litbuy",
    "/hipobuy-coupons-2026": "/hipobuy-coupons",
    "/telegram-oopbuy": "/telegram-litbuy",
  };
  for (const [source, destination] of Object.entries(phase3)) assert.equal(map.get(source), destination, source);
  assert.ok(map.size >= 14 + 36, `expected the 36 new redirects, have ${map.size}`);
  for (const [source, destination] of map) {
    assert.ok(!map.has(destination), `chain: ${source} → ${destination} → ${map.get(destination)}`);
    assert.ok(redirects.every((r) => r.permanent), "permanent");
  }
});

test("topic duplicates redirect to one page per topic; older redirects resolve to the final page", async () => {
  const { default: redirects } = await import("@/data/consolidated-page-redirects.json");
  const map = new Map(redirects.map((r) => [r.source, r.destination]));
  const sample: Record<string, string> = {
    "/nike-spreadsheet": "/brands/nike",
    "/collections/best-nike-finds": "/brands/nike",
    "/guides/best-moncler-finds": "/brands/moncler",
    "/best-litbuy-finds": "/litbuy-finds",
    "/best-litbuy-bags-2026": "/collections/best-bags",
  };
  for (const [source, destination] of Object.entries(sample)) assert.equal(map.get(source), destination, source);
  for (const kept of ["/litbuy-spreadsheet", "/litbuy-finds", "/brands/nike", "/collections/best-moncler-finds", "/finds", "/latest-finds"]) {
    assert.ok(!map.has(kept), `${kept} must stay live`);
  }
  const { default: nextConfig } = await import("../../../next.config");
  const all = await nextConfig.redirects!();
  for (const r of all) assert.ok(!map.has(r.destination), `chain: ${r.source} → ${r.destination}`);
});

test("2026-12-23 doorway list: look-alikes merge, noindex pages stay live and are never redirect targets", async () => {
  const { default: redirects } = await import("@/data/consolidated-page-redirects.json");
  const { default: noindex } = await import("@/data/noindex-pages.json");
  const map = new Map(redirects.map((r) => [r.source, r.destination]));
  assert.equal(map.get("/kakobuy-coupons"), "/litbuy-coupons");
  assert.equal(map.get("/sneaker-finds"), "/categories/shoes");
  assert.equal(map.get("/best-litbuy-finds-2026"), "/litbuy-finds");
  assert.equal(noindex.length, 37);
  for (const path of noindex) {
    assert.ok(!map.has(path), `noindex page also redirected: ${path}`);
    assert.ok(![...map.values()].includes(path), `redirect lands on noindex page: ${path}`);
  }
  for (const frozen of ["/", "/litbuy-coupons", "/telegram-litbuy", "/litbuy-finds", "/litbuy-spreadsheet"]) {
    assert.ok(!map.has(frozen) && !noindex.includes(frozen), frozen);
  }
});
