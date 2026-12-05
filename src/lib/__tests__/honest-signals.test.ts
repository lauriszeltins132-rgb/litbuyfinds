import assert from "node:assert/strict";
import test from "node:test";
import { getAllProducts } from "@/lib/products";
import { getProductBadges } from "@/lib/product-badges";
import { getProductFreshnessLabel } from "@/lib/product-freshness";
import { getSearchIndex } from "@/lib/search-suggestions";
import { HIDDEN_COLLECTION_SLUGS } from "@/lib/share-collections";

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

test("hidden collections are not offered in site search", () => {
  const hrefs = getSearchIndex().map((item) => item.href);
  for (const slug of HIDDEN_COLLECTION_SLUGS) assert.ok(!hrefs.includes(`/collections/${slug}`), slug);
});
