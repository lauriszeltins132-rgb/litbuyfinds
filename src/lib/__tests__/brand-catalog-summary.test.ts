import { test } from "node:test";
import assert from "node:assert/strict";
import { getBrandCatalogSummary } from "@/lib/seo-content";
import type { Product } from "@/lib/types";

const item = (over: Partial<Product>): Product => ({
  id: "1",
  product_name: "X",
  category: "Shoes",
  category_slug: "shoes",
  sheet: "",
  group: "category",
  price: 20,
  affiliate_link: "",
  qc_link: "",
  image: "",
  ...over,
});

test("brand summary counts real product types, prices and QC links from the brand's own listings", () => {
  const summary = getBrandCatalogSummary("Acme", [
    item({ price: 10, qc_link: "https://qc" }),
    item({ price: 90 }),
    item({ category: "Trending Now", group: "featured", price: 40 }),
    item({ price: null }),
  ]);
  assert.equal(
    summary,
    "LitBuy Finds tracks 4 listings for Acme. Main product types: shoes (3). " +
      "Listed prices run from $10 to $90 (median $40), and 2 are under $50. 1 of 4 has a QC photo link."
  );
});

test("brand summary skips price and type lines it has no data for", () => {
  assert.equal(
    getBrandCatalogSummary("Acme", [item({ group: "featured", price: null })]),
    "LitBuy Finds tracks 1 listing for Acme. None have a QC photo link yet, so check the seller photos closely."
  );
});
