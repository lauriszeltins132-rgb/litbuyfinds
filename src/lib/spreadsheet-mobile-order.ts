import catalogData from "@/data/products.json";
import mobilePriority from "@/data/spreadsheet-mobile-priority.json";
import type { Product } from "./types";

/** Marketplace listing behind an affiliate link, e.g. "weidian/7902507677". */
function listingKey(affiliateLink: string | undefined): string | null {
  const match = affiliateLink?.match(/\/(weidian|taobao|1688)\/(\d+)/i);
  return match ? `${match[1].toLowerCase()}/${match[2]}` : null;
}

const catalogListingById = new Map(
  (catalogData as Product[]).map((product) => [
    product.id,
    listingKey(product.affiliate_link),
  ])
);

/**
 * The Mobile snapshot's numeric IDs were assigned separately from the
 * catalog sync, so a later sync can hand the same number to a different
 * product. Keep the ID only when the catalog row with that ID is the same
 * listing; otherwise move the Mobile product to its own "m" namespace so
 * links, ordering and lookups never resolve to the wrong product.
 */
export function resolveMobileProductId(product: Product): string {
  if (!catalogListingById.has(product.id)) return product.id;
  const catalogListing = catalogListingById.get(product.id);
  const mobileListing = listingKey(product.affiliate_link);
  if (catalogListing && catalogListing === mobileListing) return product.id;
  return `m${product.id}`;
}

const rawProducts = mobilePriority.products as Product[];
const idMap = new Map(
  rawProducts.map((product) => [product.id, resolveMobileProductId(product)])
);

/**
 * Current Mobile-tab products.
 * `orderedIds` stays in sheet order (row 1 → row 129).
 * Display priority is the reverse: the newest rows lead.
 * Historical /finds order stays on the shared browse catalog.
 */
const orderedIds = (mobilePriority.orderedIds as string[]).map(
  (id) => idMap.get(id) ?? id
);
const priorityProducts: Product[] = rawProducts.map((product) => ({
  ...product,
  id: idMap.get(product.id) ?? product.id,
}));
const productsById = new Map(
  priorityProducts.map((product) => [product.id, product])
);
const rank = new Map(
  orderedIds.map((id, index) => [id, orderedIds.length - 1 - index])
);

export const SPREADSHEET_MOBILE_TAB = mobilePriority.tab;

export function spreadsheetMobileExtras(): Product[] {
  return priorityProducts;
}

/** Mobile products from the newest sheet row to the earliest. */
export function spreadsheetMobileProductsNewestFirst(): Product[] {
  const newest: Product[] = [];
  for (let index = orderedIds.length - 1; index >= 0; index -= 1) {
    const product = productsById.get(orderedIds[index]);
    if (product) newest.push(product);
  }
  return newest;
}

/**
 * Homepage-only: Mobile rows newest first with their ORIGINAL snapshot IDs.
 * The homepage swaps each row for the catalog product with that ID, so it
 * keeps showing exactly what it shows today. Kept separate on purpose until
 * the Mobile prices are corrected; do not use for spreadsheet links.
 */
export function homepageLegacyMobileProductsNewestFirst(): Product[] {
  const byRawId = new Map(rawProducts.map((product) => [product.id, product]));
  const rawOrder = mobilePriority.orderedIds as string[];
  const newest: Product[] = [];
  for (let index = rawOrder.length - 1; index >= 0; index -= 1) {
    const product = byRawId.get(rawOrder[index]);
    if (product) newest.push(product);
  }
  return newest;
}

/** Append Mobile products that are not already in the shared browse catalog. */
export function mergeSpreadsheetMobileProducts(catalog: Product[]): Product[] {
  const seen = new Set(catalog.map((product) => product.id));
  const extras = priorityProducts.filter((product) => !seen.has(product.id));
  if (extras.length === 0) return catalog;
  return [...catalog, ...extras];
}

/**
 * Featured order on /litbuy-spreadsheet: every current Mobile product first,
 * newest sheet row first, then the historical catalog in its existing order.
 */
export function orderSpreadsheetMobileFirst(products: Product[]): Product[] {
  const head: Product[] = [];
  const tail: Product[] = [];
  for (const product of products) {
    if (rank.has(product.id)) head.push(product);
    else tail.push(product);
  }
  head.sort(
    (a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0)
  );
  return [...head, ...tail];
}
