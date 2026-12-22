import type { CategoryInfo, Product } from "./types";
import productsData from "@/data/products.json";
import { getBrandsFromProducts } from "./brands";
import { filterBrowsableProducts } from "./catalog-filters";
import {
  compareProductVisualQuality,
  passesCardDisplayGate,
} from "./product-image-presentation";
import { auditCatalogPrices, hasExactPrice } from "./pricing";
import { isDeadImageUrl } from "./dead-images";
import { validateImageUrl } from "./image-url";
import unavailableListings from "@/data/unavailable-listings.json";
import findSearchEvidence from "@/data/find-search-evidence.json";
import findCanonicalMap from "@/data/find-canonical-map.json";

function normalizeProduct(product: Product): Product {
  const validation = validateImageUrl(product.image);
  const normalized = validation.valid ? validation.normalized : "";
  if (normalized && isDeadImageUrl(normalized)) {
    return { ...product, image: "" };
  }
  return {
    ...product,
    image: normalized,
  };
}

const normalizedProducts = filterBrowsableProducts(
  (productsData as Product[]).map(normalizeProduct)
);

/** Catalog listings — excludes poor-quality or missing images. */
const catalogProducts = normalizedProducts.filter((product) => {
  if (!product.image) return false;
  return passesCardDisplayGate(product);
});

/**
 * Listings deleted at the seller. Their product pages stay (product lookup, slugs and
 * sitemap use `catalogProducts`), but rails, grids, catalog and search use
 * `listedProducts`, so the next healthy product takes the slot and counts stay the same.
 */
const UNAVAILABLE_LISTING_IDS = new Set<string>(unavailableListings.ids);
const KEEP_INDEXED_IDS = new Set<string>(unavailableListings.keepIndexed);
const listedProducts = catalogProducts.filter(
  (product) => !UNAVAILABLE_LISTING_IDS.has(product.id)
);

export function sortWithImagesFirst(items: Product[]): Product[] {
  return [...items].sort((a, b) => {
    const visual = compareProductVisualQuality(a, b);
    if (visual !== 0) return visual;
    const aScore = (a.image ? 2 : 0) + (a.qc_link ? 1 : 0);
    const bScore = (b.image ? 2 : 0) + (b.qc_link ? 1 : 0);
    return bScore - aScore;
  });
}

export function getAllProducts(): Product[] {
  return sortWithImagesFirst(listedProducts);
}

export function isUnavailableListing(id: string): boolean {
  return UNAVAILABLE_LISTING_IDS.has(id);
}

/** Pages with no QC link that never had a Google impression: thin, so kept out of the index. */
// Duplicate rows of one seller listing share a canonical page, so the listing is judged as a group.
const SEARCH_EVIDENCE_IDS = new Set<string>(findSearchEvidence.ids);
const CANONICAL_TARGETS = findCanonicalMap.targets as Record<string, string>;
const groupOf = (id: string) => CANONICAL_TARGETS[id] ?? id;
const GROUPS_WITH_EVIDENCE = new Set(
  (productsData as Product[])
    .filter((product) => product.qc_link?.trim() || SEARCH_EVIDENCE_IDS.has(product.id))
    .map((product) => groupOf(product.id))
);
const THIN_IDS = new Set(
  (productsData as Product[])
    .map((product) => product.id)
    .filter((id) => !GROUPS_WITH_EVIDENCE.has(groupOf(id)))
);

/**
 * Noindex and out of the sitemap: unavailable listings (except those that still get search
 * traffic) and thin pages. The page stays reachable for visitors and links either way.
 */
export function isNoindexListing(id: string): boolean {
  if (UNAVAILABLE_LISTING_IDS.has(id)) return !KEEP_INDEXED_IDS.has(id);
  return THIN_IDS.has(id);
}

/**
 * Same as getAllProducts / getLatestProducts but still including unavailable listings.
 * Only for computing rotation windows, so removing a dead listing does not shift which
 * products a rotating rail shows (the dead item is replaced, nothing else moves).
 */
export function getAllProductsIncludingUnavailable(): Product[] {
  return sortWithImagesFirst(catalogProducts);
}

export function getLatestProductsIncludingUnavailable(): Product[] {
  return sortWithImagesFirst(
    catalogProducts.filter((product) => product.category_slug === "latest-finds")
  );
}

export function getProductById(id: string): Product | undefined {
  return normalizedProducts.find((product) => product.id === id);
}

export function getTrendingProducts(): Product[] {
  return sortWithImagesFirst(
    listedProducts.filter((product) => product.category_slug === "trending-now")
  );
}

export function getLatestProducts(): Product[] {
  return sortWithImagesFirst(
    listedProducts.filter((product) => product.category_slug === "latest-finds")
  );
}

export function getDealProducts(maxPrice = 30): Product[] {
  return sortWithImagesFirst(
    listedProducts.filter(
      (product) =>
        hasExactPrice(product.price) && (product.price as number) <= maxPrice
    )
  );
}

export function getQcProducts(): Product[] {
  return sortWithImagesFirst(
    listedProducts.filter((product) => product.qc_link && product.qc_link.length > 0)
  );
}

export function getProductsByCategorySlug(slug: string): Product[] {
  return sortWithImagesFirst(
    listedProducts.filter((product) => product.category_slug === slug)
  );
}

export function getCatalogStats() {
  const withImages = catalogProducts.filter((p) => p.image).length;
  const withQc = catalogProducts.filter((p) => p.qc_link).length;
  const uniqueUrls = new Set(catalogProducts.map((p) => p.affiliate_link)).size;

  const priceAudit = auditCatalogPrices(catalogProducts);

  return {
    total: catalogProducts.length,
    withImages,
    withQc,
    uniqueUrls,
    brands: getBrandsFromProducts(catalogProducts).length,
    categories: getCategories().filter((c) => c.group === "category").length,
    prices: {
      exact: priceAudit.exact,
      unavailable: priceAudit.unavailable,
      checkLatest: priceAudit.checkLatest,
      nullInSource: priceAudit.nullInSource,
    },
  };
}

export function getCategories(): CategoryInfo[] {
  const map = new Map<string, CategoryInfo>();

  for (const product of catalogProducts) {
    const existing = map.get(product.category_slug);
    const listed = UNAVAILABLE_LISTING_IDS.has(product.id) ? 0 : 1;
    if (existing) {
      existing.count += 1;
      existing.listedCount = (existing.listedCount ?? 0) + listed;
    } else {
      map.set(product.category_slug, {
        name: product.category,
        slug: product.category_slug,
        count: 1,
        listedCount: listed,
        href:
          product.group === "featured"
            ? product.category_slug === "trending-now"
              ? "/trending"
              : "/latest-finds"
            : `/categories/${product.category_slug}`,
        group: product.group,
      });
    }
  }

  const categoryOrder = [
    "trending-now",
    "latest-finds",
    "shoes",
    "hoodies-and-pants",
    "coats-and-jackets",
    "tshirts-and-shorts",
    "accessories",
    "electronics",
  ];

  return categoryOrder
    .filter((slug) => map.has(slug))
    .map((slug) => map.get(slug)!);
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  return getCategories().find((category) => category.slug === slug);
}

export { catalogProducts, catalogProducts as products };
