import assert from "node:assert/strict";
import test from "node:test";
import { getAllProducts } from "@/lib/products";
import { getProductBadges } from "@/lib/product-badges";
import { getProductFreshnessLabel } from "@/lib/product-freshness";

test("badges and freshness only claim what the catalog tabs say", () => {
  for (const product of getAllProducts()) {
    const kinds = getProductBadges(product, { maxBadges: 10 }).map((b) => b.kind);
    assert.ok(!kinds.includes("popular"), product.id);
    if (kinds.includes("trending")) assert.equal(product.category_slug, "trending-now", product.id);
    if (kinds.includes("new")) assert.equal(product.category_slug, "latest-finds", product.id);
    const label = getProductFreshnessLabel(product);
    assert.equal(label, product.category_slug === "latest-finds" ? "Added recently" : null, product.id);
  }
});
