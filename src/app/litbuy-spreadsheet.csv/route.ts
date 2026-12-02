import { buildCatalogCsv } from "@/lib/catalog-csv";
import { getAllProducts } from "@/lib/products";
import { mergeSpreadsheetMobileProducts } from "@/lib/spreadsheet-mobile-order";

export const dynamic = "force-static";

/**
 * Read-only CSV export of the catalog, e.g. for Google Sheets IMPORTDATA.
 * Same products as /litbuy-spreadsheet: the catalog plus the current Mobile-tab finds.
 */
export function GET() {
  const products = mergeSpreadsheetMobileProducts(getAllProducts());
  return new Response(buildCatalogCsv(products), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="litbuy-spreadsheet.csv"',
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
