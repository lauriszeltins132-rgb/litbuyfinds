import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkBlockPrice } from "../sheet-model-parser.mjs";
import { SPREADSHEET_SHEETS } from "../spreadsheet-import-shared.mjs";
import { runSpreadsheetSync } from "../spreadsheet-sync-core.mjs";
import {
  assignNewIds,
  checkCatalogIds,
  checkRunLimits,
  checkTabCompleteness,
  checkTabIdentity,
  findPriceConflicts,
  parseSheetTabs,
} from "../sync-guardrails.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

/* ---------- tiny sheet builder (same encoding as the live editor page) ---------- */

const link = (id) => ({ 2: 131075, 3: [2, "LINK"], 24: `https://litbuy.com/product/weidian/${id}?inviteCode=SMKS` });
const text = (s) => ({ 2: 3, 3: [2, s] });
const num = (n) => ({ 2: 3, 3: [{ 1: 3, 3: n }] });
const image = (u) => ({ 2: 8214, 7: [{ 1: 7, 8: [u, 1] }] });

function tabEntry(index, gid, name) {
  const inner = JSON.stringify([index, 0, gid, [{ 1: [[0, 0, name]] }]]);
  return `[21350203,${JSON.stringify(inner)}]`;
}

/** Editor page for one tab: tab list + one chunk of product rows (name|LINK|CNY|USD|image). */
function page(gid, tabs, rows) {
  const width = 6;
  const cells = rows.map((r) => [
    [text(r.name)], [link(r.id)], [num(r.cny)], [num(r.usd)], r.image === false ? [] : [image(`https://i.postimg.cc/x${r.id}/p.png`)], [],
  ]).flat();
  const chunk = [[gid, 0, rows.length, 0, width], [], null, cells];
  const bootstrap = { changes: { firstchunk: [[1, JSON.stringify(chunk)]] } };
  const tabList = tabs.map(([i, g, n]) => tabEntry(i, g, n)).join(",");
  return `<script>var bootstrapData = ${JSON.stringify(bootstrap)}; var x=[${tabList}];</script>`;
}

const LIVE_TABS = [
  [0, "470997016", "📱 Mobile📱"],
  [2, "1185828767", "🔍Latest Finds 🔍"],
  [4, "2124324948", "🔥Trending Now 🔥"],
  [6, "623384649", "👞SHOES👞"],
];
const sheetsFor = (...slugs) => SPREADSHEET_SHEETS.filter((s) => slugs.includes(s.slug));

/* ---------------------------------- tab identity ---------------------------------- */

test("parses the sheet's tab list", () => {
  const tabs = parseSheetTabs(page("1185828767", LIVE_TABS, []));
  assert.deepEqual(tabs.map((t) => [t.gid, t.name]), LIVE_TABS.map(([, g, n]) => [g, n]));
});

test("config maps Trending Now to its real gid (not the Mobile tab)", () => {
  const trending = SPREADSHEET_SHEETS.find((s) => s.slug === "trending-now");
  assert.equal(trending.gid, "2124324948");
  assert.ok(!SPREADSHEET_SHEETS.some((s) => s.gid === "470997016"), "Mobile tab must not be imported");
});

test("tab identity: repurposed gid aborts with a clear message", () => {
  const stale = [{ slug: "trending-now", sheet: "🔥Trending Now 🔥", gid: "470997016" }];
  const { errors } = checkTabIdentity(stale, parseSheetTabs(page("x", LIVE_TABS, [])));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /now "📱 Mobile📱"/);
});

test("tab identity: missing gid, unreadable tab list, untracked tabs", () => {
  const tabs = parseSheetTabs(page("x", LIVE_TABS, []));
  assert.match(checkTabIdentity([{ slug: "x", sheet: "X", gid: "999" }], tabs).errors[0], /no longer exists/);
  assert.match(checkTabIdentity(sheetsFor("latest-finds"), []).errors[0], /could not read/);
  const ok = checkTabIdentity(sheetsFor("latest-finds", "trending-now"), tabs);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.untracked.map((t) => t.gid).sort(), ["470997016", "623384649"]);
});

/* ------------------------------ layout / completeness ------------------------------ */

test("completeness: a repurposed tab (embedded pictures, no names) fails", () => {
  const blocks = Array.from({ length: 10 }, (_, i) => ({ name: i < 1 ? "x" : "", usd: 5, image: i < 1 ? "u" : "", layout: "compact" }));
  assert.ok(checkTabCompleteness(blocks).errors.some((e) => /own row/.test(e)));
  assert.ok(checkTabCompleteness([{ ...blocks[0], layout: "standard" }, blocks[1]]).errors.some((e) => /mixed/.test(e)));
  assert.ok(checkTabCompleteness([]).errors.length > 0);
  const good = Array.from({ length: 10 }, () => ({ name: "n", usd: 5, image: "u", layout: "standard" }));
  assert.deepEqual(checkTabCompleteness(good).errors, []);
});

/* ------------------------------------ currency ------------------------------------ */

test("currency: own $ cell only, $3-$1,000, ¥/$ 6.0-7.6, $ never >= ¥", () => {
  assert.deepEqual(checkBlockPrice({ usd: 20, cny: 140 }), { price: 20, issue: null });
  assert.equal(checkBlockPrice({ usd: 37, cny: 37 }).issue, "usd_not_below_cny"); // "37¥" written as dollars
  assert.equal(checkBlockPrice({ usd: 140, cny: 20 }).issue, "usd_not_below_cny"); // columns swapped
  assert.equal(checkBlockPrice({ usd: 5.69, cny: 37 }).issue, null); // 6.5 — fine
  assert.equal(checkBlockPrice({ usd: 2.15, cny: 14 }).issue, "price_out_of_range"); // double-converted
  assert.equal(checkBlockPrice({ usd: 24.71, cny: 653 }).issue, "price_cny_mismatch"); // neighbour's ¥
  assert.equal(checkBlockPrice({ usd: null, cny: 140 }).issue, "price_missing");
});

test("currency: the sync never converts between ¥ and $", () => {
  for (const file of ["../spreadsheet-sync-core.mjs", "../sheet-model-parser.mjs", "../sync-guardrails.mjs"]) {
    const src = fs.readFileSync(path.join(here, file), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    assert.doesNotMatch(src, /[*/]\s*(6\.5|7(\.0+)?|6\.\d+|CNY_TO_USD|USD_TO_CNY|EXCHANGE_RATE)\b/, `${file} contains currency math`);
  }
});

/* ------------------------------- conflicts and IDs ------------------------------- */

test("price conflicts: same listing with two prices is flagged", () => {
  const set = findPriceConflicts([
    { listingId: "a", price: 20 }, { listingId: "a", price: 20 },
    { listingId: "b", price: 20 }, { listingId: "b", price: 34.29 },
  ]);
  assert.deepEqual([...set], ["b"]);
});

test("IDs: above every catalog ID and never a Mobile snapshot ID", () => {
  assert.deepEqual(assignNewIds(["1", "3802"], ["3803", "3805"], 3), ["3804", "3806", "3807"]);
  assert.deepEqual(checkCatalogIds([{ id: "1" }, { id: "2" }]), []);
  assert.match(checkCatalogIds([{ id: "1" }, { id: "1" }])[0], /duplicate/);
});

test("run limits: too many new products, or a tab rejecting most new rows", () => {
  assert.deepEqual(checkRunLimits({ added: 15, perSheet: { a: { added: 11, failed: 1 } } }), []);
  assert.match(checkRunLimits({ added: 401, perSheet: {} })[0], /limit 400/);
  assert.match(checkRunLimits({ added: 2, perSheet: { t: { added: 2, failed: 87 } } })[0], /87 of 89/);
  assert.deepEqual(checkRunLimits({ added: 0, perSheet: { t: { added: 0, failed: 3 } } }), []); // too few to judge
});

/* ------------------------------- end-to-end (no network) ------------------------------- */

const existing = [{ id: "100", product_name: "Old", affiliate_link: "https://litbuy.com/product/weidian/1?inviteCode=SMKS" }];

function fakeFetch(pages) {
  return async (gid) => pages[gid];
}

test("sync: imports clean rows from the right tabs with safe IDs", async () => {
  const sheets = sheetsFor("latest-finds", "trending-now");
  const report = await runSpreadsheetSync({
    dryRun: true, sheets, sheetDelayMs: 0, existingProducts: existing, mobileSnapshotIds: ["101"],
    fetchHtml: fakeFetch({
      "1185828767": page("1185828767", LIVE_TABS, [
        { id: 1, name: "Old", cny: 140, usd: 20 },
        { id: 2, name: "Nike Tee", cny: 140, usd: 20 },
        { id: 3, name: "Stussy Tee", cny: 70, usd: 10 },
      ]),
      "2124324948": page("2124324948", LIVE_TABS, [{ id: 4, name: "LV Wallet", cny: 140, usd: 20 }]),
    }),
  });
  assert.equal(report.aborted, false, report.sheetErrors.join("; "));
  assert.deepEqual(report.newProducts.map((p) => [p.id, p.name, p.price, p.category_slug]), [
    // config order: Trending Now is scanned before Latest Finds
    ["(102)", "LV Wallet", 20, "trending-now"],
    ["(103)", "Nike Tee", 20, "latest-finds"],
    ["(104)", "Stussy Tee", 10, "latest-finds"],
  ]);
  assert.equal(report.duplicatesSkipped, 1);
});

test("sync: aborts (writes nothing) when a configured gid now holds another tab", async () => {
  const stale = [{ ...sheetsFor("trending-now")[0], gid: "470997016" }];
  const report = await runSpreadsheetSync({
    dryRun: true, sheets: stale, sheetDelayMs: 0, existingProducts: existing, mobileSnapshotIds: [],
    fetchHtml: fakeFetch({ "470997016": page("470997016", LIVE_TABS, [{ id: 9, name: "x", cny: 140, usd: 20 }]) }),
  });
  assert.equal(report.aborted, true);
  assert.equal(report.catalogTotalAfter, existing.length);
  assert.ok(report.sheetErrors.some((e) => /Mobile/.test(e)));
});

test("sync: a listing with two different prices is skipped, not guessed", async () => {
  const report = await runSpreadsheetSync({
    dryRun: true, sheets: sheetsFor("latest-finds"), sheetDelayMs: 0, existingProducts: existing, mobileSnapshotIds: [],
    fetchHtml: fakeFetch({
      "1185828767": page("1185828767", LIVE_TABS, [
        { id: 7, name: "Chrome Hearts Pants", cny: 240, usd: 34.29 },
        { id: 7, name: "Chrome Hearts Pants", cny: 195, usd: 27.86 },
        { id: 8, name: "Nike Tee", cny: 140, usd: 20 },
      ]),
    }),
  });
  assert.deepEqual(report.newProducts.map((p) => p.name), ["Nike Tee"]);
  assert.equal(report.failuresByReason.price_conflict_between_rows, 2);
});
