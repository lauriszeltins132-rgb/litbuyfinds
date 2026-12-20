import assert from "node:assert/strict";
import test from "node:test";
import evidence from "@/data/find-search-evidence.json";
import productsData from "@/data/products.json";
import { isNoindexListing, isUnavailableListing } from "@/lib/products";

const products = productsData as { id: string; qc_link?: string }[];
const live = products.filter((p) => !isUnavailableListing(p.id));
const seen = new Set(evidence.ids);

test("thin product pages (no QC link, never shown in Google) are noindex", () => {
  const thin = live.find((p) => !p.qc_link?.trim() && !seen.has(p.id));
  assert.ok(thin, "fixture: a thin live product exists");
  assert.equal(isNoindexListing(thin.id), true, thin.id);
});

test("pages with a QC link or Google impressions stay indexable", () => {
  const withQc = live.find((p) => p.qc_link?.trim() && !seen.has(p.id));
  const withImpressions = live.find((p) => !p.qc_link?.trim() && seen.has(p.id));
  assert.ok(withQc && withImpressions, "fixtures exist");
  assert.equal(isNoindexListing(withQc.id), false, withQc.id);
  assert.equal(isNoindexListing(withImpressions.id), false, withImpressions.id);
});

test("current Mobile drops (m-prefixed ids) are not affected", () => {
  assert.equal(isNoindexListing("m12345"), false);
});

test("rows of one listing are judged together: a duplicate follows its canonical page", async () => {
  const { default: map } = await import("@/data/find-canonical-map.json");
  const targets = map.targets as Record<string, string>;
  for (const [dup, target] of Object.entries(targets)) {
    if (isUnavailableListing(dup) || isUnavailableListing(target)) continue; // the unavailable rule decides those
    assert.equal(isNoindexListing(dup), isNoindexListing(target), `${dup} → ${target}`);
  }
});
