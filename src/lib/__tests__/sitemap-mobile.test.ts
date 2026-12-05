import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "@/app/sitemap";
import { spreadsheetMobileExtras } from "@/lib/spreadsheet-mobile-order";
import { getProductSlug } from "@/lib/slugs";
import { SITE_URL } from "@/lib/site";

test("sitemap lists Mobile-only pages, not catalog duplicates or shop-banner photos", () => {
  const urls = new Set(sitemap().map((entry) => entry.url));
  const mobileUrl = (id: string) => {
    const product = spreadsheetMobileExtras().find((p) => p.id === id);
    assert.ok(product, id);
    return `${SITE_URL}/find/${getProductSlug(product)}`;
  };
  assert.ok(urls.has(mobileUrl("m3688")));
  assert.ok(!urls.has(mobileUrl("m3696"))); // shop banner shared by 4 listings
  const mobileOnly = [...urls].filter((url) => /-m\d+$/.test(url));
  assert.equal(mobileOnly.length, 95);
});
