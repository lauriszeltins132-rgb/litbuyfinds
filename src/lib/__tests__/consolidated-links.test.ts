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
  assert.equal(consolidatedPath("/kakobuy-coupons"), "/kakobuy-coupons");
});
