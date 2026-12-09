import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { LITBUY_COUPONS_OFFER } from "../litbuy-coupons-page";

const SRC = fileURLToPath(new URL("../..", import.meta.url));
// The only "$500" kept anywhere (owner, files 24/25): the existing FAQ question and its answer on /litbuy-coupons.
const ALLOWED = [
  'question: "Does LitBuy give $500 in coupons when you register?",',
  "we didn't find a $500 figure on LitBuy's site.",
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" || name === "data" || name === "generated" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

test("no $500 claim anywhere in src, except the kept /litbuy-coupons FAQ", () => {
  const hits = sourceFiles(SRC).flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .map((line, i) => ({ where: `${file.slice(SRC.length)}:${i + 1}`, line }))
      .filter(({ line }) => line.includes("$500") && !ALLOWED.some((ok) => line.includes(ok)))
  );
  assert.deepEqual(hits, []);
});

test('German "500 $" appears only inside the explanatory block of the DE copy (owner phase 1, file 30)', () => {
  const de = "lib/i18n/de/litbuy-gutscheine.ts";
  const amount500 = /500\s*(\$|€|USD|Euro|Dollar)/i;
  const outside = sourceFiles(SRC).flatMap((file) => {
    const lines = readFileSync(file, "utf8").split("\n");
    const isDe = file.slice(SRC.length) === de;
    const start = isDe ? lines.findIndex((l) => l.includes("NO-500 BLOCK START")) : -1;
    const end = isDe ? lines.findIndex((l) => l.includes("NO-500 BLOCK END")) : -1;
    if (isDe) assert.ok(start >= 0 && end > start, "markers present");
    return lines
      .map((line, i) => ({ where: `${file.slice(SRC.length)}:${i + 1}`, line, i }))
      .filter(({ line, i }) => amount500.test(line) && !(isDe && i > start && i < end));
  });
  assert.deepEqual(outside, []);
});

test("shared offer constant has no welcome-pack amount any more", () => {
  assert.equal("welcomePack" in LITBUY_COUPONS_OFFER, false);
  assert.equal(LITBUY_COUPONS_OFFER.newUserCouponCount, "17");
  assert.equal(LITBUY_COUPONS_OFFER.headline, "17 Shipping Coupons (incl. 40% Off Shipping)");
});

test("support pages use the headline only as a label, never inside a sentence", () => {
  const src = readFileSync(join(SRC, "lib/litbuy-coupon-support-pages.ts"), "utf8");
  const uses = src.match(/[^\n]{0,40}\$\{LITBUY_COUPONS_OFFER\.headline\}[^\n]{0,3}/g) ?? [];
  for (const use of uses) assert.match(use, /headline offer( we track)?: \$\{LITBUY_COUPONS_OFFER\.headline\}\./, use);
  assert.equal(uses.length, 2);
});
