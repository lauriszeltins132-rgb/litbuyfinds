import assert from "node:assert/strict";
import test from "node:test";
import products from "@/data/products.json";
import mobilePriority from "@/data/spreadsheet-mobile-priority.json";
import committed from "@/data/mobile-catalog-listings.json";
import { buildMobileCatalogListings } from "../../../scripts/generate-mobile-catalog-listings.mjs";

test("mobile catalog listings match products.json (run scripts/generate-mobile-catalog-listings.mjs if not)", () => {
  assert.deepEqual(committed, buildMobileCatalogListings(products, mobilePriority.products));
});
