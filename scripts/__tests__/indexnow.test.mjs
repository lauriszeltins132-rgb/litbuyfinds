import assert from "node:assert/strict";
import test from "node:test";
import { changedUrls, parseSitemap } from "../lib/indexnow.mjs";

test("IndexNow submits only new URLs and URLs whose lastmod changed", () => {
  const xml = `<urlset>
<url><loc>https://litbuyfinds.io</loc><changefreq>daily</changefreq></url>
<url><loc>https://litbuyfinds.io/brands/nike</loc><lastmod>2026-12-21T10:00:00.000Z</lastmod></url>
<url><loc>https://litbuyfinds.io/find/new-item</loc></url>
</urlset>`;
  const entries = parseSitemap(xml);
  assert.deepEqual(entries, [
    "https://litbuyfinds.io|",
    "https://litbuyfinds.io/brands/nike|2026-12-21T10:00:00.000Z",
    "https://litbuyfinds.io/find/new-item|",
  ]);
  const previous = ["https://litbuyfinds.io|", "https://litbuyfinds.io/brands/nike|2026-12-01T20:43:47.370Z"];
  assert.deepEqual(changedUrls(entries, previous), [
    "https://litbuyfinds.io/brands/nike",
    "https://litbuyfinds.io/find/new-item",
  ]);
  assert.equal(changedUrls(entries, []).length, 3);
});
