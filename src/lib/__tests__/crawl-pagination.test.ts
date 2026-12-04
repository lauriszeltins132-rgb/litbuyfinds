import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CRAWL_PAGE_SIZE,
  crawlExtraPages,
  crawlPageCount,
  crawlPageHref,
  crawlPageItems,
  parseCrawlPage,
} from "../crawl-pagination";

test("pages cover every item exactly once, in order", () => {
  const items = Array.from({ length: CRAWL_PAGE_SIZE * 2 + 5 }, (_, i) => i);
  const pages = crawlPageCount(items.length);
  assert.equal(pages, 3);
  const joined = Array.from({ length: pages }, (_, i) => crawlPageItems(items, i + 1)).flat();
  assert.deepEqual(joined, items);
  assert.deepEqual(crawlExtraPages(items.length), [2, 3]);
  assert.deepEqual(crawlExtraPages(10), []);
});

test("page 1 is the base URL; only canonical 2..N parse", () => {
  assert.equal(crawlPageHref("/brands/nike", 1), "/brands/nike");
  assert.equal(crawlPageHref("/brands/nike", 3), "/brands/nike/page/3");
  const total = CRAWL_PAGE_SIZE * 3;
  assert.equal(parseCrawlPage("2", total), 2);
  assert.equal(parseCrawlPage("3", total), 3);
  for (const bad of ["1", "4", "0", "02", "2.0", "abc", ""]) {
    assert.equal(parseCrawlPage(bad, total), null, bad);
  }
});
