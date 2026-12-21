// IndexNow key: public by design (served at /<key>.txt so search engines can verify submissions).
export const INDEXNOW_KEY = "883b4074d7a0e14ad05776cab047e795";

/** One `loc|lastmod` entry per sitemap <url>; lastmod is "" when the sitemap has none. */
export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1] ?? "";
    const lastmod = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1] ?? "";
    return `${loc}|${lastmod}`;
  }).filter((entry) => !entry.startsWith("|"));
}

/** URLs that are new, or whose lastmod changed, since the last successful submission. */
export function changedUrls(entries, previousEntries) {
  const seen = new Set(previousEntries);
  return [...new Set(entries.filter((entry) => !seen.has(entry)).map((entry) => entry.split("|")[0]))];
}
