import type { Product } from "./types";

/**
 * Only the owner's Latest Finds tab says an item is new. Catalog ids carry no dates,
 * so nothing else gets a time-based label ("this week", "recently indexed").
 */
export function getProductFreshnessLabel(product: Product): string | null {
  return product.category_slug === "latest-finds" ? "Added recently" : null;
}
