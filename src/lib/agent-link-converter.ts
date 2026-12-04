import { buildAgentListingUrl } from "./agents";
import { extractWeidianItemId } from "./weidian-link";

export type LinkConversion =
  | { ok: true; itemId: string; url: string }
  | { ok: false; reason: "empty" | "unrecognized" }
  | { ok: false; reason: "unsupported"; platform: "Taobao" | "Tmall" | "1688" };

// shortcut: only Weidian items convert (same as extractWeidianItemId); add Taobao/1688 when the parser reads them.
const UNSUPPORTED: [RegExp, "Taobao" | "Tmall" | "1688"][] = [
  [/tmall\.com|\/product\/tmall\//i, "Tmall"],
  [/taobao\.com|\/product\/taobao\/|platform=taobao/i, "Taobao"],
  [/1688\.com|\/product\/1688\/|platform=(1688|ali_?1688)/i, "1688"],
];

/** Pasted Weidian or agent link → LitBuy product link with the site invite code. */
export function convertToLitBuyLink(input: string): LinkConversion {
  const text = input.trim();
  if (!text) return { ok: false, reason: "empty" };

  const itemId = extractWeidianItemId(text);
  if (itemId) {
    return { ok: true, itemId, url: buildAgentListingUrl("litbuy", "weidian", itemId) };
  }

  let decoded = text;
  try {
    decoded = decodeURIComponent(decodeURIComponent(text));
  } catch {
    // keep the raw text; malformed escapes just mean we can't read it
  }
  for (const [pattern, platform] of UNSUPPORTED) {
    if (pattern.test(decoded)) return { ok: false, reason: "unsupported", platform };
  }
  return { ok: false, reason: "unrecognized" };
}
