import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCatalogCsv,
  buildCatalogCsvRow,
  CATALOG_CSV_COLUMNS,
  escapeCsvCell,
} from "@/lib/catalog-csv";
import { getAllProducts } from "@/lib/products";
import {
  mergeSpreadsheetMobileProducts,
  spreadsheetMobileExtras,
} from "@/lib/spreadsheet-mobile-order";
import type { Product } from "@/lib/types";

const base: Product = {
  id: "42",
  product_name: "Test Hoodie",
  category: "Hoodies",
  category_slug: "hoodies",
  sheet: "Hoodies",
  group: "category",
  price: 24.5,
  affiliate_link: "https://litbuy.com/product/weidian/123456?inviteCode=OLD",
  qc_link: "https://t.me/example/1",
  image: "",
};

describe("catalog csv", () => {
  it("quotes cells and neutralises formulas", () => {
    assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
    assert.equal(escapeCsvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
    assert.equal(escapeCsvCell("-5"), `"'-5"`);
  });

  it("uses the current SMKS invite and a trusted price", () => {
    const row = buildCatalogCsvRow(base);
    assert.equal(row[2], "24.50");
    assert.equal(row[3], "Weidian");
    assert.equal(row[4], "Yes");
    assert.match(row[5], /inviteCode=SMKS/);
    assert.doesNotMatch(row[5], /OLD/);
    assert.match(row[6], /^https:\/\/litbuyfinds\.io\/find\/.+-42$/);
  });

  it("leaves untrusted prices blank", () => {
    assert.equal(buildCatalogCsvRow({ ...base, price: 1 })[2], "");
    assert.equal(buildCatalogCsvRow({ ...base, price: null })[2], "");
  });

  it("builds a full export with a header and one column count", () => {
    const csv = buildCatalogCsv(getAllProducts());
    const lines = csv.trimEnd().split("\r\n");
    assert.equal(lines[0], CATALOG_CSV_COLUMNS.map((c) => `"${c}"`).join(","));
    assert.ok(lines.length > 1000);
    for (const line of lines.slice(1)) {
      assert.match(line, /inviteCode=SMKS/);
    }
  });

  it("includes the Mobile-tab finds once each, all with SMKS", () => {
    const merged = mergeSpreadsheetMobileProducts(getAllProducts());
    const lines = buildCatalogCsv(merged).trimEnd().split("\r\n").slice(1);
    assert.equal(lines.length, merged.length);
    const views = lines.map((line) => line.split('","').at(-1));
    assert.equal(new Set(views).size, views.length, "no duplicate products");
    for (const mobile of spreadsheetMobileExtras()) {
      assert.ok(views.some((view) => view?.endsWith(`-${mobile.id}"`)), `missing ${mobile.id}`);
    }
    for (const line of lines) assert.match(line, /inviteCode=SMKS/);
  });
});
