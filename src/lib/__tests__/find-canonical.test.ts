import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "@/app/sitemap";
import findCanonicalMap from "@/data/find-canonical-map.json";
import { products, isNoindexListing, isUnavailableListing } from "@/lib/products";
import { getCanonicalProduct, getProductSlug } from "@/lib/slugs";
import { SITE_URL } from "@/lib/site";

const targets: Record<string, string> = findCanonicalMap.targets;
const byId = new Map(products.map((p) => [p.id, p]));
const findUrl = (id: string) => `${SITE_URL}/find/${getProductSlug(byId.get(id)!)}`;

test("every mapped duplicate points at a live row of the same listing, with no chains", () => {
  assert.equal(Object.keys(targets).length, 441);
  for (const [dupId, targetId] of Object.entries(targets)) {
    const dup = byId.get(dupId);
    const target = byId.get(targetId);
    assert.ok(dup && target, `${dupId} → ${targetId} must both be catalog pages`);
    assert.notEqual(dupId, targetId);
    assert.equal(targets[targetId], undefined, `chain via ${targetId}`);
    assert.ok(!isUnavailableListing(targetId), `target ${targetId} unavailable`);
    assert.equal(dup.affiliate_link, target.affiliate_link, `${dupId} is a different listing`);
    assert.equal(getCanonicalProduct(dup), target);
  }
});

test("sitemap lists canonical targets and drops their duplicates", () => {
  const urls = new Set(sitemap().map((entry) => entry.url));
  for (const [dupId, targetId] of Object.entries(targets)) {
    assert.ok(!urls.has(findUrl(dupId)), `duplicate ${dupId} still in sitemap`);
    // A thin listing (no QC link, never shown in Google) is noindex as a whole group.
    if (!isNoindexListing(targetId)) assert.ok(urls.has(findUrl(targetId)), `target ${targetId} missing from sitemap`);
  }
});

test("unmapped products stay self-canonical", () => {
  const unmapped = products.filter((p) => !targets[p.id]);
  assert.ok(unmapped.every((p) => getCanonicalProduct(p) === null));
});
