import assert from "node:assert/strict";
import test from "node:test";
import { convertToLitBuyLink } from "../agent-link-converter";
import { LITBUY_INVITE_CODE } from "../constants";

const ID = "7908673244";
const W = `https://weidian.com/item.html?itemID=${ID}`;
const LITBUY = `https://litbuy.com/product/weidian/${ID}?inviteCode=${LITBUY_INVITE_CODE}`;

test("converts Weidian and agent links to a LitBuy link with the SMKS invite", () => {
  assert.equal(LITBUY_INVITE_CODE, "SMKS");
  for (const link of [
    W,
    `  ${W}&wfr=c `,
    `https://hipobuy.com/product/weidian/${ID}`,
    `https://litbuy.com/product/weidian/${ID}?inviteCode=OTHER`,
    `https://www.kakobuy.com/item/details?url=${encodeURIComponent(W)}&affcode=abc`,
  ]) {
    assert.deepEqual(convertToLitBuyLink(link), { ok: true, itemId: ID, url: LITBUY }, link);
  }
});

test("names unsupported platforms instead of building a link", () => {
  const cases: [string, string][] = [
    ["https://item.taobao.com/item.htm?id=123456789", "Taobao"],
    ["https://detail.tmall.com/item.htm?id=123456789", "Tmall"],
    ["https://detail.1688.com/offer/123456789.html", "1688"],
    ["https://litbuy.com/product/taobao/123456789", "Taobao"],
    [`https://www.kakobuy.com/item/details?url=${encodeURIComponent("https://item.taobao.com/item.htm?id=1")}`, "Taobao"],
  ];
  for (const [link, platform] of cases) {
    assert.deepEqual(convertToLitBuyLink(link), { ok: false, reason: "unsupported", platform }, link);
  }
});

test("rejects empty and unreadable input", () => {
  assert.deepEqual(convertToLitBuyLink("   "), { ok: false, reason: "empty" });
  for (const text of ["nike hoodie", "https://example.com/item/1", "%E0%A4%A", "javascript:alert(1)"]) {
    assert.deepEqual(convertToLitBuyLink(text), { ok: false, reason: "unrecognized" }, text);
  }
});
