import {
  getAllProducts,
  getAllProductsIncludingUnavailable,
  getLatestProducts,
  getLatestProductsIncludingUnavailable,
  isUnavailableListing,
  sortWithImagesFirst,
} from "./products";
import { getUtcDayIndex, rotateWindow } from "./rotation-seeds";
import type { Product } from "./types";

function byNewestId(a: Product, b: Product): number {
  return Number(b.id) - Number(a.id);
}

/** Newest items from the Latest Finds sheet, then high-ID catalog additions. */
export function getRecencyPool(): Product[] {
  return buildRecencyPool(getLatestProducts(), getAllProducts());
}

function buildRecencyPool(latestProducts: Product[], allProducts: Product[]): Product[] {
  const latest = [...latestProducts].sort(byNewestId);
  const recentCatalog = allProducts
    .filter(
      (product) =>
        product.group === "category" &&
        product.category_slug !== "latest-finds" &&
        Number(product.id) >= 2700
    )
    .sort(byNewestId);

  const seen = new Set<string>();
  const merged: Product[] = [];

  for (const product of [...latest, ...recentCatalog]) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    merged.push(product);
  }

  return sortWithImagesFirst(merged);
}

function sliceRotating(pool: Product[], window: number, day: number): Product[] {
  return rotateWindow(pool, window, day, "recency-pool");
}

/**
 * Rotates daily so the homepage always feels fresh.
 * The window is placed on the pool *including* unavailable listings, so removing a dead
 * listing never shifts the window; dead items are skipped and the next items fill in.
 */
export function getNewToday(limit = 12): Product[] {
  const fullPool = buildRecencyPool(
    getLatestProductsIncludingUnavailable(),
    getAllProductsIncludingUnavailable()
  ).filter((product) => product.image);
  const window = sliceRotating(fullPool, limit, getUtcDayIndex());
  if (window.length === 0) return window;

  const start = fullPool.indexOf(window[0]);
  const picked: Product[] = [];
  for (let i = 0; i < fullPool.length && picked.length < limit; i++) {
    const product = fullPool[(start + i) % fullPool.length];
    if (!isUnavailableListing(product.id)) picked.push(product);
  }
  return picked;
}

/** Latest arrivals from the past week window in the dataset. */
export function getNewThisWeek(limit = 36): Product[] {
  return getRecencyPool().slice(0, limit);
}

/** Full latest-finds sheet plus recent high-ID catalog items. */
export function getNewThisMonth(limit = 120): Product[] {
  return getRecencyPool().slice(0, limit);
}

export function getRecentlyAddedPreview(limit = 12): Product[] {
  return getNewToday(limit);
}

export function getRecencyCounts() {
  const pool = getRecencyPool();
  const withImages = pool.filter((product) => product.image);
  return {
    today: getNewToday(withImages.length).length,
    week: getNewThisWeek(pool.length).length,
    month: pool.length,
  };
}
