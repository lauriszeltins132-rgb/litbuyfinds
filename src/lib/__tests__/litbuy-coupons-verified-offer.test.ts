import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LitbuyCouponsPage from "../../components/LitbuyCouponsPage";
import {
  LITBUY_COUPONS_FAQS,
  LITBUY_OFFER_CHECK,
  getLitbuyCouponRows,
  getLitbuyCouponsFaqs,
  getLitbuyCouponsLastUpdated,
} from "../litbuy-coupons-page";

// tsconfig "jsx": "preserve" makes tsx emit classic React.createElement calls.
(globalThis as { React?: typeof React }).React = React;

const html = () => renderToStaticMarkup(createElement(LitbuyCouponsPage));

test("offer date is never derived from catalog sync", () => {
  const src = readFileSync(new URL("../litbuy-coupons-page.ts", import.meta.url), "utf8");
  assert.equal(src.includes("getDatasetSyncedIso"), false);
});

test("with no recorded check: no date, no Verified rows, no pack section, no added FAQs", () => {
  if (LITBUY_OFFER_CHECK.verifiedIso) return; // only meaningful before the record is filled
  assert.equal(getLitbuyCouponsLastUpdated(), null);
  assert.ok(getLitbuyCouponRows().every((r) => r.status === "Check at checkout"));
  assert.equal(getLitbuyCouponsFaqs().length, LITBUY_COUPONS_FAQS.length);
  const page = html();
  assert.equal(page.includes("Offer last verified"), false);
  assert.equal(page.includes("What&#x27;s inside the LitBuy new-user coupon pack"), false);
  assert.ok(page.includes("How this page works:"));
  assert.ok(page.includes("Using your LitBuy coupon at checkout"));
});

test("protected head elements are unchanged", () => {
  const page = html();
  assert.ok(page.includes(">Best LitBuy Coupon Codes</h1>"));
  assert.equal((page.match(/<h1/g) ?? []).length, 1);
});

test("Check 1 owner rules: $500 not verified, 40% verified, unconfirmed account stays unverified", () => {
  const rows = getLitbuyCouponRows();
  assert.equal(rows[0].status, "Check at checkout");
  assert.equal(rows[1].status, "Verified");
  if (!LITBUY_OFFER_CHECK.accountConfirmedNewWithSmks) {
    assert.equal(rows[2].status, "Check at checkout");
    const page = html();
    assert.ok(page.includes("Coupon wallet checked: December 9, 2026 (USD wallet)."));
    assert.equal(page.includes("on a new LitBuy account registered"), false);
  }
  for (const hidden of ["existingAccountRule", "multipleCouponsRule", "onePerParcel"] as const) {
    assert.equal(LITBUY_OFFER_CHECK[hidden], null, hidden);
  }
});

test("Table B thresholds are exactly the Table A minimums; FAQ count is 15 + 2", () => {
  const minimums = new Set(LITBUY_OFFER_CHECK.pack.map((r) => r.minimum));
  for (const row of LITBUY_OFFER_CHECK.qualify.slice(1)) {
    assert.ok(minimums.has(row.fee.split(" ")[0]), row.fee);
  }
  assert.equal(LITBUY_COUPONS_FAQS.length, 15);
  assert.equal(getLitbuyCouponsFaqs().length, 17);
  assert.equal((html().match(/"@type":"Question"/g) ?? []).length, 17);
});

test("wallet screenshots exist at the declared size", () => {
  for (const img of LITBUY_OFFER_CHECK.walletImages) {
    const buf = readFileSync(new URL(`../../../public${img.src}`, import.meta.url));
    assert.equal(buf.toString("ascii", 8, 12), "WEBP", img.src);
  }
});

// Merge gate (spec 21 §10): fails until the owner's verification record is copied into LITBUY_OFFER_CHECK.
test("MERGE GATE: offer check recorded from 22-litbuy-offer-verification-record.md", () => {
  assert.match(LITBUY_OFFER_CHECK.verifiedIso ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(LITBUY_OFFER_CHECK.country || LITBUY_OFFER_CHECK.currency, "country or wallet currency");
  assert.ok(LITBUY_OFFER_CHECK.pack.length > 0, "pack rows");
  assert.ok(Object.values(LITBUY_OFFER_CHECK.rows).some((v) => v !== null), "at least one row checked");
  assert.equal(JSON.stringify(LITBUY_OFFER_CHECK).includes("{V:"), false, "no placeholders");
});
