/**
 * Weidian item ID from a pasted link, or null. Supported (formats seen in community sheets):
 * - Weidian:      weidian.com/item.html?itemID=… (any subdomain, any param order, itemId too)
 * - Agent:        …/product/weidian/<id> (LitBuy, OopBuy, HipoBuy, …)
 * - Agent ?url=:  …?url=<encoded Weidian link> (KakoBuy, AllChinaBuy, iTaoBuy, …)
 * shortcut: Taobao, Tmall, 1688 and ?platform= links are not read; add them when the catalog has those items.
 */
export function extractWeidianItemId(text: string): string | null {
  let value = text.trim();
  // ?url= links carry the Weidian link percent-encoded, sometimes twice.
  for (let pass = 0; pass < 3; pass += 1) {
    const agent = value.match(/\/product\/weidian\/(\d+)/i);
    if (agent) return agent[1];
    if (/weidian\.com\//i.test(value)) {
      const item = value.match(/\bitemid=(\d+)/i);
      if (item) return item[1];
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      return null;
    }
    if (decoded === value) return null;
    value = decoded;
  }
  return null;
}
