/**
 * Server-rendered paging for brand and category pages, so crawlers reach every product
 * through plain HTML links. Page 1 is the existing page; pages 2..N live at
 * `<basePath>/page/<n>` (path URLs, not filter query strings). Order is the input order.
 */
export const CRAWL_PAGE_SIZE = 48;

export function crawlPageCount(total: number): number {
  return Math.max(1, Math.ceil(total / CRAWL_PAGE_SIZE));
}

export function crawlPageItems<T>(items: T[], page: number): T[] {
  return items.slice((page - 1) * CRAWL_PAGE_SIZE, page * CRAWL_PAGE_SIZE);
}

export function crawlPageHref(basePath: string, page: number): string {
  return page <= 1 ? basePath : `${basePath}/page/${page}`;
}

/** Pages 2..N for generateStaticParams; page 1 is the base URL, never /page/1. */
export function crawlExtraPages(total: number): number[] {
  return Array.from({ length: crawlPageCount(total) - 1 }, (_, i) => i + 2);
}

/** Parses a route param; null for anything that is not a canonical page 2..N. */
export function parseCrawlPage(raw: string, total: number): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const page = Number(raw);
  return page >= 2 && page <= crawlPageCount(total) ? page : null;
}
