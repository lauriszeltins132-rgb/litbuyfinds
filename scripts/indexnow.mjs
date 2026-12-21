// Submits new or changed sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver...).
// Usage: node scripts/indexnow.mjs [--state <file>] [--dry-run]
// Without a state file every sitemap URL is submitted; the state is written only after a successful submit.
// shortcut: content edits on pages without a sitemap lastmod are not detected; add lastmod there if Bing lags.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { INDEXNOW_KEY, changedUrls, parseSitemap } from "./lib/indexnow.mjs";

const HOST = "litbuyfinds.io";
const args = process.argv.slice(2);
const statePath = args.includes("--state") ? args[args.indexOf("--state") + 1] : null;
const dryRun = args.includes("--dry-run");

const res = await fetch(`https://${HOST}/sitemap.xml`);
if (!res.ok) throw new Error(`sitemap fetch failed: ${res.status}`);
const entries = parseSitemap(await res.text());
if (entries.length === 0) throw new Error("sitemap has no URLs");

const previous = statePath && existsSync(statePath) ? readFileSync(statePath, "utf8").split("\n").filter(Boolean) : [];
const urls = changedUrls(entries, previous);
console.log(`${entries.length} sitemap URLs, ${urls.length} new or changed`);

if (dryRun) {
  console.log(urls.slice(0, 20).join("\n"));
  process.exit(0);
}

for (let i = 0; i < urls.length; i += 10000) {
  const post = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
      urlList: urls.slice(i, i + 10000),
    }),
  });
  console.log(`IndexNow ${post.status} for ${Math.min(urls.length - i, 10000)} URLs`);
  if (post.status !== 200 && post.status !== 202) {
    throw new Error(`IndexNow rejected the submission: ${post.status} ${await post.text()}`);
  }
}

if (statePath) writeFileSync(statePath, entries.join("\n") + "\n");
