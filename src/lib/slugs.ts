import type { Product } from "./types";
import { getEffectiveProductTitle } from "./product-title-quality";
import { isUnavailableListing, products } from "./products";
import findCanonicalMap from "@/data/find-canonical-map.json";
import { spreadsheetMobileExtras } from "./spreadsheet-mobile-order";

const mobileProductsById = new Map(
  spreadsheetMobileExtras().map((product) => [product.id, product])
);

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getProductSlug(product: Product): string {
  const base = slugify(getEffectiveProductTitle(product)).slice(0, 55) || "find";
  return `${base}-${product.id}`;
}

export function getProductHref(product: Product): string {
  return `/find/${getProductSlug(product)}`;
}

export function getProductBySlug(slug: string): Product | undefined {
  const id = slug.split("-").pop();
  if (!id) return undefined;

  const byId =
    products.find((product) => product.id === id) ?? mobileProductsById.get(id);
  if (byId) return byId;

  return products.find((product) => getProductSlug(product) === slug);
}

const canonicalTargets: Record<string, string> = findCanonicalMap.targets;

/**
 * Duplicate row of a seller listing → the row whose page is canonical (`find-canonical-map.json`).
 * Null means the page is its own canonical. Stays null unless the target is a live row of the same
 * listing that is not itself mapped, so a later sync can never create a chain or point at a dead page.
 */
export function getCanonicalProduct(product: Product): Product | null {
  const targetId = canonicalTargets[product.id];
  if (!targetId || canonicalTargets[targetId]) return null;
  const target = products.find((candidate) => candidate.id === targetId);
  if (!target || isUnavailableListing(target.id) || target.affiliate_link !== product.affiliate_link) {
    return null;
  }
  return target;
}

export function getAllProductSlugs(): string[] {
  return products.map(getProductSlug);
}
