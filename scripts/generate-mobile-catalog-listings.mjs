#!/usr/bin/env node
// Catalog listing keys for the Mobile-tab ids only, so the client-side Mobile ordering
// can resolve id clashes without bundling the whole products.json.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));

/** Same rule as listingKey in src/lib/spreadsheet-mobile-order.ts. */
export function listingKey(affiliateLink) {
  const match = affiliateLink?.match(/\/(weidian|taobao|1688)\/(\d+)/i);
  return match ? `${match[1].toLowerCase()}/${match[2]}` : null;
}

export function buildMobileCatalogListings(products, mobileProducts) {
  const ids = new Set(mobileProducts.map((product) => product.id));
  const out = {};
  // Later rows win, like the Map the module used to build from the full catalog.
  for (const product of products) {
    if (ids.has(product.id)) out[product.id] = listingKey(product.affiliate_link);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = buildMobileCatalogListings(
    read("src/data/products.json"),
    read("src/data/spreadsheet-mobile-priority.json").products
  );
  fs.writeFileSync(
    path.join(root, "src/data/mobile-catalog-listings.json"),
    `${JSON.stringify(out, null, 2)}\n`
  );
  console.log(`mobile-catalog-listings: ${Object.keys(out).length} ids`);
}
