import type { Product } from "./types";
import { getEffectiveProductTitle } from "./product-title-quality";

/** Kept apart from slugs.ts so client components can build URLs without bundling the catalog. */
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
