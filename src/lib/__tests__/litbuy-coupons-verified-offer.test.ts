import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { eventToCommands } from "../analytics-durable";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LitbuyCouponsPage from "../../components/LitbuyCouponsPage";
import {
  LITBUY_COUPONS_FAQS,
  LITBUY_COUPONS_METADATA,
  LITBUY_OFFER_CHECK,
  getLitbuyCouponRows,
  getLitbuyCouponsFaqs,
  getLitbuyFixedCouponTotal,
  getLitbuyQualifyBands,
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

const visibleText = () =>
  html()
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:)])/g, "$1"); // tag stripping leaves a space before punctuation that HTML doesn't have

test("owner rules: SMKS account confirmed, $500 still unverified", () => {
  const rows = getLitbuyCouponRows();
  assert.equal(LITBUY_OFFER_CHECK.accountConfirmedNewWithSmks, true);
  assert.equal(rows[0].status, "Check at checkout", "welcome pack ($500)");
  assert.equal(LITBUY_OFFER_CHECK.rows.welcomePack, null, "only a full captured pack >= $500 may verify it");
  assert.equal(rows[1].status, "Verified", "40% shipping");
  assert.equal(rows[2].status, "Verified", "invite code SMKS");
  assert.equal(LITBUY_OFFER_CHECK.walletCount, 17);
  for (const hidden of ["existingAccountRule", "multipleCouponsRule", "onePerParcel"] as const) {
    assert.equal(LITBUY_OFFER_CHECK[hidden], null, hidden);
  }
  const text = visibleText();
  for (const banned of ["On paper", "40% is the larger", "LitBuy advertises", "≈12%", "about 12%", "you will get", "you'll get", "guarantee", "It doesn't reduce your coupons", "Not captured"]) {
    assert.equal(text.toLowerCase().includes(banned.toLowerCase()), false, banned);
  }
});

test("$500 only in the kept FAQ (file 24): LitBuy's official offer is 17 coupons incl. 40%", () => {
  const text = visibleText();
  const hits = [...text.matchAll(/\$500/g)].map((m) => text.slice(Math.max(0, m.index - 70), m.index + 54).trim());
  const allowed = [
    /Does LitBuy give \$500 in coupons when you register\?/, // existing FAQ question (kept)
    /we didn't find a \$500 figure on LitBuy's site/, // its answer
  ];
  for (const hit of hits) assert.ok(allowed.some((re) => re.test(hit)), `unexpected $500: "${hit}"`);
  assert.ok(text.includes("Matches LitBuy's official new-user offer: 17 shipping coupons, including 40% off shipping."));
  // 40% is one of the 17, never an 18th
  for (const re of [/\+ ?17\b/, /plus 17\b/i, /40% off[^.]{0,40}\+ ?17/i]) assert.equal(re.test(text), false, String(re));
  assert.ok(text.includes("1 of 17 shipping coupons"));
  assert.ok(text.includes("17 shipping coupons (incl. the 40% coupon)"));
  assert.ok(text.includes("All 17 coupons, including the 40% coupon,"));
  const ctas = [...html().matchAll(/<a[^>]*href="https:\/\/litbuy\.com[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  assert.ok(ctas.length >= 4);
  for (const label of ctas) assert.equal(label.includes("$500"), false, label);
});

test("approved title and meta; H1 unchanged", () => {
  assert.equal(LITBUY_COUPONS_METADATA.title, "Best LitBuy Coupon Codes (2026) | 40% Off Shipping");
  assert.equal(
    LITBUY_COUPONS_METADATA.description,
    "We tested LitBuy coupon code SMKS on a new account: 17 shipping coupons, incl. 40% off shipping + $409.89 in fixed coupons. Original screenshots inside."
  );
  assert.equal(LITBUY_COUPONS_METADATA.description.length, 152);
  assert.equal(LITBUY_COUPONS_METADATA.h1, "Best LitBuy Coupon Codes");
});

test("analytics: copy + proof events allow-listed; clicks carry stage, labels say registration-link", () => {
  const route = readFileSync(new URL("../../app/api/analytics/event/route.ts", import.meta.url), "utf8");
  for (const name of ['"coupon_proof_signup_click"', '"coupon_code_copy"', '"stage"']) assert.ok(route.includes(name), name);
  const funnel = readFileSync(new URL("../coupon-funnel.ts", import.meta.url), "utf8");
  assert.match(funnel, /stage: event\.endsWith\("_signup_click"\) \? "registration_link_click"/);
  for (const f of ["../../components/StatsDashboard.tsx", "../../components/DurableStats.tsx"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.equal(/label: "(Signup|Sign-ups?|Registrations?|Register)[ "]/.test(src), false, f);
  }
  // copy is an intent signal: counted per day, never as a registration-link click
  const cmds = eventToCommands({ event: "coupon_code_copy", location: "coupon_hero_code" }, new Date("2026-12-09T10:00:00Z"));
  assert.equal(cmds.some((c) => String(c[1]).includes("place:clicks")), false);
});

test("new proof CTA reports coupon_proof_signup_click as a coupon click", () => {
  const src = readFileSync(new URL("../../components/LitbuyCouponsPage.tsx", import.meta.url), "utf8");
  assert.match(src, /location="litbuy_coupons_proof"\s+funnelEvent="coupon_proof_signup_click"/);
  const cmds = eventToCommands(
    { event: "coupon_proof_signup_click", location: "coupon_proof", variant: "mobile", href: "/litbuy-coupons", sessionId: "s1" },
    new Date("2026-12-09T10:00:00Z")
  );
  assert.deepEqual(cmds[1], ["HINCRBY", "a:d:2026-12-09:place:clicks", "coupon_proof · mobile · /litbuy-coupons", "1"]);
});

test("Table A total is computed from the numeric pack", () => {
  assert.deepEqual(getLitbuyFixedCouponTotal(), { qty: 15, total: "$409.89" });
});

test("Table B matches spec 21 §12.2 exactly", () => {
  assert.deepEqual(getLitbuyQualifyBands(), [
    { fee: "$0.01 – $8.82", highest: "$3.53", fortyPercent: "$0.00 – $3.53" },
    { fee: "$8.83 – $35.16", highest: "$3.53", fortyPercent: "$3.53 – $14.06" },
    { fee: "$35.17 – $88.17", highest: "$4.24", fortyPercent: "$14.07 – $35.27" },
    { fee: "$88.18 – $141.18", highest: "$10.60", fortyPercent: "$35.27 – $56.47" },
    { fee: "$141.19 – $176.52", highest: "$16.96", fortyPercent: "$56.48 – $70.61" },
    { fee: "$176.53 – $353.22", highest: "$21.20", fortyPercent: "$70.61 – $141.29" },
    { fee: "$353.23 – $883.32", highest: "$42.40", fortyPercent: "$141.29 – $353.33" },
    { fee: "$883.33 or more", highest: "$106.02", fortyPercent: "$353.33 or more" },
  ]);
});

test("Table B boundary: $8.82 is the last fee where $3.53 >= 40%", () => {
  const [first, second] = getLitbuyQualifyBands();
  assert.equal(first.fee, "$0.01 – $8.82");
  assert.equal(second.fee, "$8.83 – $35.16");
  assert.ok(353 * 10 >= 882 * 4 && 353 * 10 < 883 * 4);
});

test("Table B: every cent $0.01–$1,000 lands in one band with the right coupon", () => {
  const toCents = (x: string) => Math.round(Number(x.replace(/[$,]/g, "")) * 100);
  const bands = getLitbuyQualifyBands().map((b) => {
    const [lo, hi] = b.fee.replace(" or more", "").split(" – ");
    return { lo: toCents(lo), hi: hi === undefined ? Infinity : toCents(hi), v: toCents(b.highest), b };
  });
  const fixed = LITBUY_OFFER_CHECK.fixedCoupons.map((c) => ({ v: Math.round(c.value * 100), m: Math.round(c.minimum * 100) }));
  for (let f = 1; f <= 100000; f++) {
    const hits = bands.filter((b) => f >= b.lo && f <= b.hi);
    assert.equal(hits.length, 1, `fee ${f}`);
    assert.equal(hits[0].v, Math.max(...fixed.filter((c) => c.m <= f).map((c) => c.v)), `fee ${f}`);
    // the band split: fixed >= 40% exactly in the first band only
    const fixedWins = hits[0].v * 10 >= f * 4;
    assert.equal(fixedWins, f <= 882, `fee ${f}`);
  }
});

test("FAQ schema stays at 15; new H2s avoid repeating 'LitBuy coupon'", () => {
  assert.equal(LITBUY_COUPONS_FAQS.length, 15);
  assert.equal(getLitbuyCouponsFaqs().length, 15);
  const page = html();
  assert.equal((page.match(/"@type":"Question"/g) ?? []).length, 15);
  for (const h of ["What&#x27;s inside the new-user coupon pack", "Using a coupon at checkout", "Why isn&#x27;t my coupon showing?"]) {
    assert.ok(page.includes(h), h);
  }
});

test("gallery: 4 linked, lazy, async images with alt text and size", () => {
  const page = html();
  for (const [i, img] of LITBUY_OFFER_CHECK.walletImages.entries()) {
    const buf = readFileSync(new URL(`../../../public${img.src}`, import.meta.url));
    assert.equal(buf.toString("ascii", 8, 12), "WEBP", img.src);
    assert.ok(page.includes(`aria-label="Open screenshot ${i + 1} of 4 at full size"`));
    assert.ok(img.alt.length > 40);
  }
  assert.equal((page.match(/decoding="async"/g) ?? []).length, 5, "4 gallery images + the desktop proof thumbnail");
  assert.equal((page.match(/loading="lazy"/g) ?? []).length >= 4, true);
});

// Merge gate (spec 21 §10): fails until the owner's verification record is copied into LITBUY_OFFER_CHECK.
test("MERGE GATE: offer check recorded from 22-litbuy-offer-verification-record.md", () => {
  assert.match(LITBUY_OFFER_CHECK.verifiedIso ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(LITBUY_OFFER_CHECK.country || LITBUY_OFFER_CHECK.currency, "country or wallet currency");
  assert.ok(LITBUY_OFFER_CHECK.pack.length > 0, "pack rows");
  assert.ok(Object.values(LITBUY_OFFER_CHECK.rows).some((v) => v !== null), "at least one row checked");
  assert.equal(JSON.stringify(LITBUY_OFFER_CHECK).includes("{V:"), false, "no placeholders");
});
