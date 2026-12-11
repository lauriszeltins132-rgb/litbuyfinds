import assert from "node:assert/strict";
import test from "node:test";
import { buildProductMetaDescription } from "@/lib/metadata-copy";

test("product meta: brand once, QC wording only with a QC link, no verification claim", () => {
  const withQc = buildProductMetaDescription({ name: "Dior Hoodie", brand: "Dior", price: "$30.00", hasQc: true });
  assert.equal(withQc, "Dior Hoodie from $30.00: LitBuy agent link and community QC photos.");
  const noQc = buildProductMetaDescription({ name: "Air Max 90", brand: "Nike", price: null, hasQc: false });
  assert.equal(noQc, "Nike Air Max 90: LitBuy agent link.");
  assert.doesNotMatch(withQc + noQc, /verified|tested/i);
});
