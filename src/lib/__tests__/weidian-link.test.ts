import assert from "node:assert/strict";
import test from "node:test";
import { filterProducts, defaultFilters } from "../filters";
import { getAllProducts } from "../products";
import { extractWeidianItemId } from "../weidian-link";

const ID = "7908673244";
const W = `https://weidian.com/item.html?itemID=${ID}`;
const enc = encodeURIComponent;

test("reads every supported link form", () => {
  const supported = [
    // Weidian
    W,
    `https://shop1234567.v.weidian.com/item.html?itemID=${ID}&wfr=c&ifr=itemdetail`,
    `https://weidian.com/item.html?p=iphone&itemID=${ID}&a=b&spider_token=4572`,
    `https://weidian.com/item.html?itemId=${ID}&vc_cps_track=1459920903_0_0`,
    `https://weidian.com/item.html?p=iphone&amp;itemID=${ID}&amp;wfr=c`,
    `weidian.com/item.html?itemID=${ID}`,
    `  ${W}  `,
    // Agent /product/weidian/<id>
    `https://litbuy.com/product/weidian/${ID}?inviteCode=SMKS`,
    `https://www.oopbuy.com/product/weidian/${ID}`,
    `https://hipobuy.com/product/weidian/${ID}`,
    `https://litbuy.com/product/weidian/${W}`,
    // Agent ?url=<Weidian link>
    `https://m.kakobuy.com/pages/goods-detail/goods-detail?url=${enc(W)}&affcode=abc`,
    `https://www.kakobuy.com/item/details?url=${enc(W)}`,
    `https://m.allchinabuy.com/home/#/goodsDetail?url=${enc(W)}`,
    `https://www.allchinabuy.com/en/page/buy/?from=search-input&url=${enc(W)}`,
    `https://www.itaobuy.com/product-detail?url=${enc(enc(W))}`,
  ];
  for (const link of supported) assert.equal(extractWeidianItemId(link), ID, link);
});

test("ignores text and unsupported links", () => {
  const unsupported = [
    "",
    "nike hoodie",
    "moncler 7908673244",
    "https://item.taobao.com/item.htm?id=7908673244",
    "https://detail.tmall.com/item.htm?id=7908673244",
    "https://detail.1688.com/offer/7908673244.html",
    "https://www.acbuy.com/product/?id=7908673244&platform=WEIDIAN",
    "https://litbuy.com/product/taobao/7908673244",
    "https://example.com/item.html?itemID=7908673244",
    "https://k.youshop10.com/abcdef",
    "https://weidian.com/item.html?itemID=",
    "https://www.kakobuy.com/item/details?url=%E0%A4%A",
  ];
  for (const text of unsupported) assert.equal(extractWeidianItemId(text), null, text);
});

test("a pasted link finds exactly the catalog products for that item", () => {
  const products = getAllProducts();
  const id = extractWeidianItemId(products[0].affiliate_link ?? "");
  assert.ok(id);
  const expected = products.filter((p) => extractWeidianItemId(p.affiliate_link ?? "") === id);
  for (const link of [`https://weidian.com/item.html?itemID=${id}`, `https://www.kakobuy.com/item/details?url=${enc(`https://weidian.com/item.html?itemID=${id}`)}`]) {
    const found = filterProducts(products, { ...defaultFilters, search: link });
    assert.deepEqual(found.map((p) => p.id).sort(), expected.map((p) => p.id).sort(), link);
  }
  assert.equal(filterProducts(products, { ...defaultFilters, search: "https://weidian.com/item.html?itemID=1" }).length, 0);
});
