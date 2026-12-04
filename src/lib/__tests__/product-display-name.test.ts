import assert from "node:assert/strict";
import test from "node:test";
import { getAllProducts } from "../products";
import { getDisplayProductName, validateProduct } from "../product-validation";
import type { Product } from "../types";

const base: Product = {
  id: "t",
  product_name: "",
  category: "Trending",
  category_slug: "trending-now",
  sheet: "test",
  group: "category",
  price: 50,
  affiliate_link: "",
  qc_link: "",
  image: "",
};
const named = (product_name: string, extra: Partial<Product> = {}) =>
  validateProduct({ ...base, ...extra, product_name });

test("New Balance, x-collabs and sub-brands keep their real name", () => {
  for (const name of [
    "New Balance 9060",
    "New Balance 2002R [PK BATCH]",
    "Jordan 1 Low x Travis Scott",
    "Adidas Gazelle × Gucci[PK BATCH]",
    "Adidas Yeezy 700",
    "Nike Nocta Hot Step 2 [PK BATCH]",
  ]) {
    const result = named(name);
    assert.equal(result.displayName, name, name);
    assert.equal(result.isTitleTrusted, true, name);
  }
});

test("display fix leaves confidence and issues alone (ranking inputs)", () => {
  assert.deepEqual(named("New Balance 9060").issues, ["generic_title"]);
  assert.deepEqual(named("Adidas Yeezy 700").issues, ["multiple_brands_in_title"]);
  assert.ok(named("Adidas Yeezy 700").confidence < 0.6);
});

test("still simplifies generic and mixed-brand titles", () => {
  assert.notEqual(named("New Arrival").displayName, "New Arrival");
  assert.notEqual(named("Item").displayName, "Item");
  assert.notEqual(named("Nike Adidas Puma Socks").displayName, "Nike Adidas Puma Socks");
});

test("real catalog items that used to show as 'Find' now show their name", () => {
  const byId = new Map(getAllProducts().map((p) => [p.id, p]));
  for (const id of ["63", "73", "83", "86", "50", "57", "97"]) {
    const product = byId.get(id);
    if (!product) continue; // catalog rotates; synthetic cases above cover the rules
    assert.equal(getDisplayProductName(product), product.product_name.trim(), id);
  }
});
