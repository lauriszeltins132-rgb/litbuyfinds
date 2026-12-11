import { PUBLIC_CATALOG_COUNT, PUBLIC_QC_COUNT } from "./catalog-count-public";
import { getFindsAuthorityStats } from "./finds-authority";

export const META_SCALE = PUBLIC_CATALOG_COUNT;

export const META_AGENTS = "LitBuy, USFans, GTBuy, BoonBuy, OopBuy, Kakobuy and HipoBuy";

/** Discovery-first value stack for category and brand database pages. */
export const META_DISCOVERY_STACK =
  "agent links, spreadsheet-synced listings, and daily database updates";

/** Value stack used across descriptions — no weak openers (browse/explore/discover). */
export const META_VALUE_STACK =
  "shopping links, QC photos, shipping coupons, agent discounts and daily updates";

const DESCRIPTION_MAX = 158;
const TITLE_MAX = 58;

export function truncateMetaDescription(
  text: string,
  max = DESCRIPTION_MAX
): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  const trimmed = normalized.slice(0, max - 1).trimEnd();
  const lastSpace = trimmed.lastIndexOf(" ");
  const cut =
    lastSpace > max * 0.55 ? trimmed.slice(0, lastSpace) : trimmed;
  return `${cut}…`;
}

/** Keep titles within typical Google SERP display width. */
export function truncateMetaTitle(text: string, max = TITLE_MAX): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  const trimmed = normalized.slice(0, max - 1).trimEnd();
  const lastPipe = trimmed.lastIndexOf("|");
  const lastSpace = trimmed.lastIndexOf(" ");
  const cut =
    lastPipe > max * 0.45
      ? trimmed.slice(0, lastPipe).trimEnd()
      : lastSpace > max * 0.55
        ? trimmed.slice(0, lastSpace)
        : trimmed;
  return `${cut}…`;
}

export function getHomepageMetadataCopy() {
  const stats = getFindsAuthorityStats();
  return {
    title: truncateMetaTitle(
      `LitBuy Finds: 2026 Spreadsheet, Products & QC Photos`,
      72
    ),
    description: truncateMetaDescription(
      `Browse ${stats.totalFindsLabel} LitBuy finds and rep products — spreadsheet-synced catalog, ${stats.qcFindsLabel} with QC references, trusted agent links, category discovery and weekly updates.`
    ),
  };
}

export function getBrandsHubMetadataCopy() {
  return {
    title: truncateMetaTitle(
      `Nike, Jordan, Adidas & More | LitBuy Brand Directory`
    ),
    description: truncateMetaDescription(
      `Browse the LitBuy Finds catalog by brand — Nike, Jordan, Adidas, Louis Vuitton, Gucci and ${META_SCALE} indexed finds. ${META_VALUE_STACK}.`
    ),
  };
}

/** CollectionPage / on-page name — distinct from homepage title to avoid branded cannibalization. */
export const BRANDS_HUB_SCHEMA_NAME = "LitBuy Brand Directory";

export function getCategoriesHubMetadataCopy() {
  return {
    title: truncateMetaTitle(
      `${META_SCALE} Finds, ${PUBLIC_QC_COUNT} with QC | Shoes, Jackets & Streetwear`
    ),
    description: truncateMetaDescription(
      `${META_SCALE} categorized finds, ${PUBLIC_QC_COUNT} with QC references — sneakers, hoodies, jackets, bags and accessories. ${META_VALUE_STACK}. ${META_AGENTS}.`
    ),
  };
}

export function getTrendingMetadataCopy() {
  return {
    title: truncateMetaTitle(
      "Trending QC Finds Today | Hot Picks, Coupons & Agent Links"
    ),
    description: truncateMetaDescription(
      `Today's rotation of trending finds with ${META_VALUE_STACK}. Multi-agent checkout via ${META_AGENTS}.`
    ),
  };
}

export function getCollectionsHubMetadataCopy() {
  return {
    title: truncateMetaTitle(
      `${META_SCALE} Curated Collections | QC Finds, Brands & Deals`
    ),
    description: truncateMetaDescription(
      `Hand-picked Nike, Jordan, Moncler and QC collections with ${META_VALUE_STACK}. ${META_AGENTS}.`
    ),
  };
}

export function getSpreadsheetMetadataCopy() {
  const stats = getFindsAuthorityStats();
  return {
    title: truncateMetaTitle(
      `LitBuy Spreadsheet 2026: Finds, QC Photos & Product Links`
    ),
    description: truncateMetaDescription(
      `Browse the LitBuy Spreadsheet — ${stats.totalFindsLabel} searchable product finds with QC photos where available, real categories, latest sync (${stats.lastSyncLabel}), and a direct Google Sheet link.`
    ),
  };
}

const CATEGORY_TITLE_SUFFIX: Record<string, string> = {
  shoes: "Nike, Jordan, Adidas & More",
  hoodies: "Streetwear Layers & QC Picks",
  jackets: "Moncler, Stone Island & More",
  tshirts: "Graphic Tees & Daily Staples",
  bags: "Designer Bags & Backpacks",
  pants: "Joggers, Cargos & Streetwear",
  "hoodies-and-pants": "Streetwear Layers & QC Picks",
  "coats-and-jackets": "Moncler, Canada Goose & More",
  "tshirts-and-shorts": "Tees, Shorts & Summer Picks",
  accessories: "Bags, Belts & Designer Picks",
  "electronic-products": "Tech & Gadget Picks",
  electronics: "Tech & Gadget Picks",
};

export function buildCategoryMetaTitle(name: string, slug: string): string {
  const suffix =
    CATEGORY_TITLE_SUFFIX[slug] ?? "QC Photos & Agent Links";
  return truncateMetaTitle(`${name} Finds & QC Photos | ${suffix}`);
}

export function buildCategoryMetaDescription(
  name: string,
  count: number
): string {
  return truncateMetaDescription(
    `${count.toLocaleString()} rep ${name.toLowerCase()} finds in the LitBuy database — ${META_DISCOVERY_STACK}.`
  );
}

const PREMIUM_BRAND_SLUGS = new Set([
  "nike",
  "jordan",
  "adidas",
  "gucci",
  "louis-vuitton",
  "moncler",
  "balenciaga",
  "prada",
  "dior",
  "chrome-hearts",
  "stussy",
]);

/** "QC Photos" only when at least one listed product of the brand has a QC link. */
export function buildBrandMetaTitle(name: string, slug: string, hasQc = true): string {
  const qc = hasQc ? "QC Photos, " : "";
  if (PREMIUM_BRAND_SLUGS.has(slug)) {
    return truncateMetaTitle(`${name} Rep Finds | ${qc}Spreadsheet & Agent Links`);
  }
  return truncateMetaTitle(`${name} LitBuy Finds | ${hasQc ? "QC Photos & " : ""}Agent Links`);
}

export function buildBrandMetaDescription(
  name: string,
  count: number,
  categoryLine: string,
  hasQc = false
): string {
  // "QC photos" only when a listing on this brand page has a QC link.
  const stack = hasQc
    ? `QC photos, ${META_DISCOVERY_STACK}`
    : `${META_DISCOVERY_STACK[0].toUpperCase()}${META_DISCOVERY_STACK.slice(1)}`;
  return truncateMetaDescription(
    `${count.toLocaleString()} ${name} rep finds in the LitBuy database — ${categoryLine}. ${stack}. ${META_AGENTS}.`
  );
}

export function buildProductMetaTitle(productName: string): string {
  return truncateMetaTitle(
    `${productName} | QC Photos, Price & Agent Links`
  );
}

/** SEO title for product detail pages — rep-find focused. */
export function buildProductRepFindTitle(options: {
  name: string;
  brand: string | null;
  categoryLabel?: string | null;
  hasQc: boolean;
  price?: string | null;
}): string {
  const { name, brand, categoryLabel, hasQc, price } = options;
  const lead =
    brand && !name.toLowerCase().includes(brand.toLowerCase())
      ? `${brand} ${name}`
      : name;
  const categoryBit = categoryLabel ? ` ${categoryLabel}` : "";
  const qcBit = hasQc ? " - QC Photos" : "";
  const priceBit = price ? ", Price" : "";
  return truncateMetaTitle(`${lead}${categoryBit} Rep Find${qcBit}${priceBit} & Agent Link`);
}

export function buildProductMetaDescription(options: {
  name: string;
  brand: string | null;
  price: string | null;
  hasQc: boolean;
}): string {
  const { name, brand, price, hasQc } = options;
  const lead =
    brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name;
  const priceBit = price ? ` from ${price}` : "";

  return truncateMetaDescription(
    `${lead}${priceBit}: LitBuy agent link${hasQc ? " and community QC photos" : ""}.`
  );
}
