import assert from "node:assert/strict";
import test from "node:test";
import {
  compareProductQualityScore,
  getProductQualityScore,
  sortByProductQuality,
} from "../product-quality-score";
import { getAllProducts } from "../products";
import { spreadsheetMobileExtras } from "../spreadsheet-mobile-order";
import type { Product } from "../types";

/** The previous implementation, kept as the reference. */
function referenceSort(items: Product[], options: { analyticsRankById?: Map<string, number> } = {}) {
  return [...items].sort((a, b) => {
    const aRank = options.analyticsRankById?.get(a.id) ?? 99;
    const bRank = options.analyticsRankById?.get(b.id) ?? 99;
    const diff =
      getProductQualityScore(b, { analyticsRank: bRank }) -
      getProductQualityScore(a, { analyticsRank: aRank });
    if (diff !== 0) return diff;
    return compareProductQualityScore(a, b);
  });
}

function shuffled<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

test("score-once sort gives exactly the same order as the previous sort", () => {
  const catalog = getAllProducts();
  const withMobile = [...spreadsheetMobileExtras(), ...catalog];
  const ranks = new Map(catalog.slice(0, 200).map((p, i) => [p.id, i % 30]));
  const inputs = [catalog, withMobile, shuffled(catalog, 7), shuffled(withMobile, 42), catalog.slice(0, 50)];
  for (const items of inputs) {
    for (const options of [{}, { analyticsRankById: ranks }]) {
      const ids = (list: Product[]) => list.map((p) => p.id);
      assert.deepEqual(ids(sortByProductQuality(items, options)), ids(referenceSort(items, options)));
    }
  }
});

test("does not change the input array", () => {
  const items = getAllProducts().slice(0, 20);
  const before = items.map((p) => p.id);
  sortByProductQuality(items);
  assert.deepEqual(items.map((p) => p.id), before);
});
