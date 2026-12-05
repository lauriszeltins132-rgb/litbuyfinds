import assert from "node:assert/strict";
import test from "node:test";
import { canonicalProductPath, isKnownSlug } from "@/middleware";

test("middleware only 404s slugs the pages themselves would not render", () => {
  for (const path of ["/find/travis-scott-hoodie-286", "/find/wrong-name-286", "/find/maison-margiela-56",
    "/brands/nike", "/categories/shoes", "/categories/hoodies"]) assert.ok(isKnownSlug(path), path);
  for (const path of ["/find/not-a-product", "/find/zzz-999999", "/brands/zzzz-nope", "/categories/zzzz-nope"])
    assert.ok(!isKnownSlug(path), path);
});

test("wrong or id-only product slugs point at the canonical product URL", () => {
  assert.equal(canonicalProductPath("/find/wrong-name-286"), "/find/travis-scott-hoodie-286");
  assert.equal(canonicalProductPath("/find/286"), "/find/travis-scott-hoodie-286");
  assert.equal(canonicalProductPath("/find/x-56"), "/find/maison-margiela-56");
  assert.equal(canonicalProductPath("/find/x-m3688"), "/find/peaceinwar-eotw-sleeve-m3688");
  for (const path of ["/find/travis-scott-hoodie-286", "/find/maison-margiela-56", "/find/peaceinwar-eotw-sleeve-m3688",
    "/find/not-a-product", "/brands/nike", "/categories/hoodies"]) assert.equal(canonicalProductPath(path), null, path);
});
