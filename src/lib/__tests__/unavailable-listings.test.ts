import assert from "node:assert/strict";
import test from "node:test";
import unavailableListings from "@/data/unavailable-listings.json";
import productsData from "@/data/products.json";
import { getAllProducts, isNoindexListing, isUnavailableListing } from "@/lib/products";

test("unavailable listings: known ids; traffic pages stay indexable but hidden from listings", () => {
  const ids = new Set(productsData.map((p) => p.id));
  for (const id of unavailableListings.ids) assert.ok(ids.has(id), `unknown id ${id}`);
  for (const id of unavailableListings.keepIndexed) {
    assert.ok(isUnavailableListing(id), `keepIndexed id ${id} is not unavailable`);
    assert.equal(isNoindexListing(id), false, id);
  }
  assert.equal(isNoindexListing("3020"), true); // deleted, no search traffic
  assert.equal(isNoindexListing("286"), false); // live listing
  const listed = new Set(getAllProducts().map((p) => p.id));
  assert.ok(unavailableListings.ids.every((id) => !listed.has(id)));
});
