import assert from "node:assert/strict";
import test from "node:test";
import siteNavigation from "@/data/site-navigation.json";
import { PUBLIC_CATALOG_COUNT, PUBLIC_LIVE_ITEMS, PUBLIC_QC_COUNT } from "@/lib/catalog-count-public";
import { getFindsAuthorityStats } from "@/lib/finds-authority";
import { getLiveSiteSignals } from "@/lib/site-signals";
import { getAllProducts } from "@/lib/products";
import { spreadsheetMobileExtras } from "@/lib/spreadsheet-mobile-order";

test("public catalog count never overstates the distinct live items on the site", () => {
  const key = (link: string | undefined, id: string) =>
    link?.match(/\/(weidian|taobao|1688)\/(\d+)/i)?.slice(1, 3).join("/").toLowerCase() ?? link ?? id;
  const live = new Set([...getAllProducts(), ...spreadsheetMobileExtras()].map((p) => key(p.affiliate_link, p.id))).size;
  const shown = Number(PUBLIC_CATALOG_COUNT.replace(/[^\d]/g, ""));
  assert.match(PUBLIC_CATALOG_COUNT, /^\d{1,3}(,\d{3})*\+$/);
  assert.ok(shown > 0 && shown <= live, `${PUBLIC_CATALOG_COUNT} vs ${live} live items`);
  assert.ok(live - shown < 200, `${PUBLIC_CATALOG_COUNT} is stale against ${live} live items`);
});

test("public QC count is distinct live listings with a QC link, never overstated", () => {
  const key = (link: string | undefined, id: string) =>
    link?.match(/\/(weidian|taobao|1688)\/(\d+)/i)?.slice(1, 3).join("/").toLowerCase() ?? link ?? id;
  const rows = [...getAllProducts(), ...spreadsheetMobileExtras()].filter((p) => p.qc_link);
  const live = new Set(rows.map((p) => key(p.affiliate_link, p.id))).size;
  const shown = Math.floor(siteNavigation.catalogStats.withQc / 10) * 10;
  assert.equal(PUBLIC_QC_COUNT, `${shown.toLocaleString("en-US")}+`);
  assert.ok(shown > 0 && shown <= live, `${shown}+ vs ${live} live QC listings`);
  assert.ok(live - shown < 50, `${shown}+ is stale against ${live} live QC listings`);
});

test("every public count label uses the same live figures", () => {
  const stats = getFindsAuthorityStats();
  assert.equal(stats.totalFindsLabel, PUBLIC_CATALOG_COUNT);
  assert.equal(stats.qcFindsLabel, PUBLIC_QC_COUNT);
  assert.equal(getLiveSiteSignals().totalIndexedLabel, PUBLIC_CATALOG_COUNT);
  // Structured data carries the exact figure the floored label is built from.
  assert.equal(PUBLIC_CATALOG_COUNT, `${(Math.floor(PUBLIC_LIVE_ITEMS / 100) * 100).toLocaleString("en-US")}+`);
});
