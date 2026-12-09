import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";

(globalThis as { React?: typeof React }).React = React;

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

// Snapshots rendered from main 17600488 (the recovery release). The DE page reuses CouponPageOffer
// and the shared offer record; this keeps every German change from altering the English page.
// Update the fixtures only with an approved change to /litbuy-coupons.
test("EN CouponPageOffer (default copy) renders exactly as released", async () => {
  const { default: CouponPageOffer } = await import("@/components/conversion/CouponPageOffer");
  assert.equal(renderToString(React.createElement(CouponPageOffer)), fixture("coupon-page-offer-en.html"));
});

test("EN /litbuy-coupons page component renders exactly as released", async () => {
  const { default: LitbuyCouponsPage } = await import("@/components/LitbuyCouponsPage");
  assert.equal(renderToString(React.createElement(LitbuyCouponsPage)), fixture("litbuy-coupons-en.html"));
});
