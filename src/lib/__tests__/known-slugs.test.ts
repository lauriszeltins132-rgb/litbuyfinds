import assert from "node:assert/strict";
import test from "node:test";
import { isKnownSlug } from "@/middleware";

test("middleware only 404s slugs the pages themselves would not render", () => {
  for (const path of ["/find/travis-scott-hoodie-286", "/find/wrong-name-286", "/find/maison-margiela-56",
    "/brands/nike", "/categories/shoes", "/categories/hoodies"]) assert.ok(isKnownSlug(path), path);
  for (const path of ["/find/not-a-product", "/find/zzz-999999", "/brands/zzzz-nope", "/categories/zzzz-nope"])
    assert.ok(!isKnownSlug(path), path);
});
