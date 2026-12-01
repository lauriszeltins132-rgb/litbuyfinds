import assert from "node:assert/strict";
import test from "node:test";
import { checkBlockPrice, parseSheetModel } from "../sheet-model-parser.mjs";
import { blockToImportRow } from "../spreadsheet-sync-core.mjs";

const GID = "123";
const link = (id) => ({ 2: 131075, 3: [2, "LINK"], 24: `https://litbuy.com/product/weidian/${id}?inviteCode=SMKS` });
const text = (s) => ({ 2: 3, 3: [2, s] });
const num = (n) => ({ 2: 3, 3: [{ 1: 3, 3: n }] });
const formula = (n) => ({ 2: 22, 7: [{ 1: 3, 3: n }] });
const image = (u) => ({ 2: 8214, 7: [{ 1: 7, 8: [u, 1] }] });
const qc = (u) => ({ 2: 131075, 3: [2, "QC"], 24: u });

/** Build an editor page with one chunk covering rows [r0, r0+rows) and cols [0, width). */
function page(r0, width, rowsOfCells) {
  const cells = rowsOfCells.flat();
  const chunk = [[GID, r0, r0 + rowsOfCells.length, 0, width], [], null, cells];
  const bootstrap = { changes: { firstchunk: [[1, JSON.stringify(chunk)]] } };
  return `<script>var bootstrapData = ${JSON.stringify(bootstrap)}; var other = 1;</script>`;
}

test("reads every field from the block's own row", () => {
  const html = page(0, 12, [
    [[text("Nike Tee")], [link("111")], [num(140)], [formula(20)], [image("https://i.postimg.cc/a/nike.png")], [qc("https://t.me/x/1")],
     [text("Stussy Tee")], [link("222")], [num(70)], [formula(10)], [image("https://i.postimg.cc/b/stussy.png")], [qc("https://t.me/x/2")]],
  ]);
  const blocks = parseSheetModel(html, GID);
  assert.equal(blocks.length, 2);
  assert.deepEqual(
    blocks.map((b) => [b.listingId, b.name, b.cny, b.usd, b.image, b.qc]),
    [
      ["111", "Nike Tee", 140, 20, "https://i.postimg.cc/a/nike.png", "https://t.me/x/1"],
      ["222", "Stussy Tee", 70, 10, "https://i.postimg.cc/b/stussy.png", "https://t.me/x/2"],
    ]
  );
});

test("resolves back-references, skips empty cells and reads compact cells", () => {
  // Row 2 repeats row 1's price via {"25": N}; N counts only non-empty cells.
  // Row 2's USD cell uses the compact positional form [null, 22, …, [value]].
  const html = page(0, 6, [
    [[text("Amiri Tee")], [link("111")], [num(140)], [formula(20)], [image("https://i.postimg.cc/a/amiri.png")], []],
    [[text("Hellstar Tee")], [link("222")], [{ 25: 2 }], [null, 22, null, null, null, null, [{ 1: 3, 3: 20 }]], [image("https://i.postimg.cc/b/hell.png")], []],
  ]);
  const [a, b] = parseSheetModel(html, GID);
  assert.equal(b.name, "Hellstar Tee");
  assert.equal(b.cny, 140);
  assert.equal(b.usd, 20);
  assert.equal(a.name, "Amiri Tee");
});

test("never borrows a neighbour's name or price when a cell is blank", () => {
  const html = page(0, 12, [
    [[text("Prada Bag")], [link("111")], [num(300)], [formula(42.86)], [image("https://i.postimg.cc/a/prada.png")], [],
     [], [link("222")], [], [], [image("https://i.postimg.cc/b/LV-Belt-3.png")], []],
  ]);
  const second = parseSheetModel(html, GID)[1];
  assert.equal(second.name, "");
  assert.equal(second.usd, null);
  assert.equal(checkBlockPrice(second).issue, "price_missing");
  assert.equal(blockToImportRow(second).reason, "price_missing");
});

test("reads a 2-column merged name, but never the previous block's QC cell", () => {
  const html = page(0, 14, [
    [[text("Ralph Lauren Hat")], [], [link("111")], [num(50)], [formula(7.14)], [image("https://i.postimg.cc/a/hat.png")], [qc("https://t.me/x/1")],
     [], [link("222")], [num(70)], [formula(10)], [image("https://i.postimg.cc/b/belt.png")], [], []],
  ]);
  const [first, second] = parseSheetModel(html, GID);
  assert.equal(first.name, "Ralph Lauren Hat");
  assert.equal(second.name, "");
});

test("detects the Trending-style layout (name | image | CNY | LINK | USD)", () => {
  const html = page(0, 5, [
    [[text("Great value Shoe blind box")], [image("https://i.postimg.cc/a/box.png")], [num(65)], [link("111")], [num(9.29)]],
  ]);
  const [b] = parseSheetModel(html, GID);
  assert.equal(b.layout, "compact");
  assert.deepEqual([b.name, b.cny, b.usd, b.image], ["Great value Shoe blind box", 65, 9.29, "https://i.postimg.cc/a/box.png"]);
});

test("price guardrails", () => {
  assert.deepEqual(checkBlockPrice({ usd: 20, cny: 140 }), { price: 20, issue: null });
  // Watches up to $1,000 are accepted (e.g. a ¥4,208 Rolex at $601.14); above that is not.
  assert.deepEqual(checkBlockPrice({ usd: 601.14, cny: 4208 }), { price: 601.14, issue: null });
  assert.equal(checkBlockPrice({ usd: 1200, cny: 8400 }).issue, "price_out_of_range");
  assert.equal(checkBlockPrice({ usd: 2, cny: 14 }).issue, "price_out_of_range");
  // $ cell does not belong to this row's ¥ cell (e.g. ¥653 next to $24.71)
  assert.equal(checkBlockPrice({ usd: 24.71, cny: 653 }).issue, "price_cny_mismatch");
  assert.deepEqual(checkBlockPrice({ usd: 20, cny: null }), { price: 20, issue: null });
});

test("import row: junk names fall back to the image name or are rejected", () => {
  const base = { platform: "weidian", listingId: "111", link: "", cny: 140, usd: 20, qc: "" };
  assert.equal(blockToImportRow({ ...base, name: "45", image: "https://i.postimg.cc/a/Canada-Goose-Vest-3.png" }).row.product_name, "Canada Goose Vest");
  assert.equal(blockToImportRow({ ...base, name: "", image: "https://i.postimg.cc/a/image-Photoroom-7.png" }).reason, "invalid_name");
  const ok = blockToImportRow({ ...base, name: "Nike Tee", image: "https://i.postimg.cc/a/x.png" }).row;
  assert.equal(ok.affiliate_link, "https://litbuy.com/product/weidian/111?inviteCode=SMKS");
  assert.equal(ok.price, 20);
});
