import Link from "next/link";
import type { Product } from "@/lib/types";
import { getProductHref } from "@/lib/slugs";
import { getDisplayProductName } from "@/lib/product-validation";
import { crawlPageCount, crawlPageHref, crawlPageItems } from "@/lib/crawl-pagination";

type CrawlPagerProps = {
  basePath: string;
  total: number;
  current: number;
  label: string;
};

/** Plain links to every listing page, rendered on the server. */
export function CrawlPager({ basePath, total, current, label }: CrawlPagerProps) {
  const pages = crawlPageCount(total);
  if (pages < 2) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {Array.from({ length: pages }, (_, i) => i + 1).map((page) =>
        page === current ? (
          <span
            key={page}
            aria-current="page"
            className="chip-active inline-flex min-h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-bold"
          >
            {page}
          </span>
        ) : (
          <Link
            key={page}
            href={crawlPageHref(basePath, page)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-border px-3 text-sm font-bold hover:border-accent/40 hover:text-accent"
          >
            {page}
          </Link>
        )
      )}
    </nav>
  );
}

type CrawlIndexProps = {
  basePath: string;
  name: string;
  products: Product[];
};

/**
 * Collapsed index on the base (page 1) listing: links its first page of products and
 * every further page, so crawlers reach products the client-only catalog hides.
 */
export function CrawlIndex({ basePath, name, products }: CrawlIndexProps) {
  const pages = crawlPageCount(products.length);
  return (
    <section className="px-4 pb-6 sm:px-6">
      <details className="mx-auto max-w-7xl rounded-2xl border border-border bg-surface/40 px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-foreground">
          All {products.length.toLocaleString("en-US")} {name} finds
          {pages > 1 ? ` · ${pages} pages` : ""}
        </summary>
        <ul className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {crawlPageItems(products, 1).map((product) => (
            <li key={product.id} className="truncate">
              <Link href={getProductHref(product)} className="text-muted hover:text-accent">
                {getDisplayProductName(product)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <CrawlPager basePath={basePath} total={products.length} current={1} label={`${name} finds pages`} />
        </div>
      </details>
    </section>
  );
}
