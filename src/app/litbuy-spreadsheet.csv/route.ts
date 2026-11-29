import { buildCatalogCsv } from "@/lib/catalog-csv";
import { getAllProducts } from "@/lib/products";

export const dynamic = "force-static";

/** Read-only CSV export of the catalog, e.g. for Google Sheets IMPORTDATA. */
export function GET() {
  return new Response(buildCatalogCsv(getAllProducts()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'inline; filename="litbuy-spreadsheet.csv"',
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
