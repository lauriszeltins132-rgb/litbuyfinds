import assert from "node:assert/strict";
import test from "node:test";
import { formatDate, formatUsd } from "../i18n/format";
import {
  DE_COMPARE,
  DE_FAQS,
  DE_GUTSCHEINE_METADATA,
  DE_GUTSCHEINE_PATH,
  DE_NO_500,
  DE_OFFER_CARD,
  DE_PACK,
  DE_WALLET_ALTS,
} from "../i18n/de/litbuy-gutscheine";
import { LOCALE_PAGE_PATHS } from "../i18n/locales";
import { LITBUY_OFFER_CHECK } from "../litbuy-coupons-page";
import sitemap from "@/app/sitemap";

const NB = " ";

test("German formatting: comma decimals, $ after the amount, whole dollars without cents", () => {
  assert.equal(formatUsd("de-DE", 40989), `409,89${NB}$`);
  assert.equal(formatUsd("de-DE", 0), `0${NB}$`);
  assert.equal(formatUsd("de-DE", 123456), `1.234,56${NB}$`);
  assert.equal(formatDate("de-DE", "2027-01-08"), "8. Januar 2027");
  assert.equal(formatDate("de-DE", "2026-12-31"), "31. Dezember 2026");
});

test("record dates match the English Table A strings, so both pages show the same check", () => {
  const en = (iso: string) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${iso}T00:00:00Z`)
    );
  const fixedRows = LITBUY_OFFER_CHECK.pack.slice(1, 1 + LITBUY_OFFER_CHECK.fixedCoupons.length);
  LITBUY_OFFER_CHECK.fixedCoupons.forEach((c, i) => {
    const row = fixedRows[i];
    assert.equal(row.coupon, `$${c.value.toFixed(2)} off`);
    assert.equal(row.qty, String(c.qty));
    assert.equal(row.validity, c.validUntil.length ? c.validUntil.map(en).join(" and ") : "not visible");
  });
  const p = LITBUY_OFFER_CHECK.percentCoupon!;
  assert.equal(LITBUY_OFFER_CHECK.pack[0].validity, `${en(p.validUntil)} (${p.validDays} days after issue)`);
});

test("German Table A: 40 % row, 8 fixed rows, 1 more; numbers from the record", () => {
  assert.equal(DE_PACK.rows.length, 10);
  assert.deepEqual(DE_PACK.rows[0], {
    coupon: `40${NB}% auf den Versand`,
    qty: "1",
    minimum: `0${NB}$`,
    validity: "8. Januar 2027 (30 Tage)",
  });
  assert.deepEqual(DE_PACK.rows[1], {
    coupon: `106,02${NB}$ Rabatt`,
    qty: "2",
    minimum: `883,33${NB}$`,
    validity: "31. Dezember 2026",
  });
  assert.equal(DE_PACK.rows[8].validity, "31. Dezember 2026 und 31. Dezember 2027");
  assert.equal(DE_PACK.rows[7].validity, "nicht sichtbar");
  assert.equal(DE_PACK.rows[9].coupon, "1 weiterer Gutschein");
  assert.match(DE_PACK.notes[0], /^Die 15 festen Gutscheine .* ergeben zusammen 409,89 \$\. Der 17\. Gutschein/);
});

test("German Table B text uses the computed crossover, not hand-typed numbers", () => {
  assert.match(
    DE_COMPARE.body ?? "",
    /Bei Versandkosten bis 8,82 \$ ist der 3,53-\$-Gutschein mindestens so viel wert wie 40 %\./
  );
  assert.equal(DE_COMPARE.rows[0].fee, `0,01${NB}$ – 8,82${NB}$`);
});

test("metadata, FAQ and alt texts: German, lengths in range, no euro amounts", () => {
  assert.ok(DE_GUTSCHEINE_METADATA.title.length <= 60, DE_GUTSCHEINE_METADATA.title);
  assert.ok(DE_GUTSCHEINE_METADATA.description.length <= 160);
  assert.equal(DE_FAQS.length, 8);
  assert.ok(DE_FAQS.every((f) => f.question && f.answer));
  assert.match(
    DE_FAQS[3].answer,
    /bis 8\. Januar 2027\)\. Die meisten festen Gutscheine liefen bis 31\. Dezember 2026, einer über 1,76 \$ bis 31\. Dezember 2027\./
  );
  const all = JSON.stringify([DE_GUTSCHEINE_METADATA, DE_PACK, DE_COMPARE, DE_FAQS]);
  assert.ok(!all.includes("€"));
  assert.equal(
    Object.keys(DE_WALLET_ALTS).sort().join(),
    LITBUY_OFFER_CHECK.walletImages.map((i) => i.src).sort().join()
  );
});

test("sitemap lists the German page once, dated by the offer check, without hreflang alternates", () => {
  assert.deepEqual(LOCALE_PAGE_PATHS, [DE_GUTSCHEINE_PATH]);
  const entries = sitemap().filter((e) => e.url === `https://litbuyfinds.io${DE_GUTSCHEINE_PATH}`);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].lastModified, LITBUY_OFFER_CHECK.verifiedIso);
  assert.equal("alternates" in entries[0], false);
});

test("no unverified claims: no 'better' verdict while the 40 % cap is unknown, no 'free' sign-up, no competitor generalisation", () => {
  const text = JSON.stringify([DE_NO_500, DE_OFFER_CARD]);
  assert.ok(!/fast immer|meistens besser|lohnt sich immer/i.test(text));
  assert.ok(!/kostenlos|gratis/i.test(text));
  assert.ok(!/Viele deutsche Seiten/.test(text));
  assert.equal(DE_OFFER_CARD.claim, "40\u00a0% Versandrabatt sichern →");
});

test("every affiliate CTA carries the advertising label", () => {
  assert.match(DE_OFFER_CARD.adLabel, /^Werbung: Affiliate-Link\./);
  assert.match(DE_OFFER_CARD.stickyText, /· Werbung$/);
});
