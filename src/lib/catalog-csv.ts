import type { Product } from "./types";
import { buildAgentProductUrl } from "./agents";
import { getProductSource } from "./affiliate-source";
import { hasExactPrice } from "./pricing";
import { getEffectiveProductTitle } from "./product-title-quality";
import { SITE_URL } from "./site";
import { getProductHref } from "./slugs";

/** Public path of the read-only catalog export. */
export const CATALOG_CSV_PATH = "/litbuy-spreadsheet.csv";

export const CATALOG_CSV_COLUMNS = [
  "Product",
  "Category",
  "Price (USD)",
  "Platform",
  "QC photos",
  "Buy on LitBuy",
  "View on LitBuyFinds",
] as const;

const PLATFORM_LABELS: Record<string, string> = {
  weidian: "Weidian",
  taobao: "Taobao",
  "1688": "1688",
};

/**
 * Quote one CSV cell. Cells that a spreadsheet app would read as a formula
 * (leading = + - @ tab or CR) get a leading apostrophe so they stay text.
 */
export function escapeCsvCell(value: string): string {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCatalogCsvRow(product: Product): string[] {
  const source = getProductSource(product.affiliate_link ?? "");
  return [
    getEffectiveProductTitle(product),
    product.category,
    hasExactPrice(product.price) ? (product.price as number).toFixed(2) : "",
    PLATFORM_LABELS[source] ?? "",
    product.qc_link ? "Yes" : "No",
    buildAgentProductUrl(product, "litbuy") ?? "",
    `${SITE_URL}${getProductHref(product)}`,
  ];
}

/**
 * Read-only CSV of the browsable catalog, sorted by category then title.
 * Only rows with a direct LitBuy product link carrying the invite code are
 * kept, so every row is actionable and credits the current invite.
 */
export function buildCatalogCsv(products: Product[]): string {
  const rows = products
    .map(buildCatalogCsvRow)
    .filter((row) => /inviteCode=/i.test(row[5]))
    .sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));

  return [CATALOG_CSV_COLUMNS as readonly string[], ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n")
    .concat("\r\n");
}
