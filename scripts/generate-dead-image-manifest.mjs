#!/usr/bin/env node
/**
 * Probes catalog image URLs and writes dead URLs to src/data/dead-image-urls.json.
 * Only 404/410 count as dead; unchecked URLs keep their last-known status, and an
 * unreliable run keeps the previous manifest (see scripts/lib/dead-image-guard.mjs).
 * Run: node scripts/generate-dead-image-manifest.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { decideManifest, probeAll } from "./lib/dead-image-guard.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const productsPath = path.join(__dirname, "../src/data/products.json");
const outPath = path.join(__dirname, "../src/data/dead-image-urls.json");
const ciMode = process.argv.includes("--ci");

const ALLOWED_HOSTS = new Set([
  "i.postimg.cc",
  "postimg.cc",
  "postimages.org",
  "i.postimages.org",
  "si.geilicdn.com",
  "cbu01.alicdn.com",
  "img.alicdn.com",
  "ae01.alicdn.com",
  "sc04.alicdn.com",
  "gd4.alicdn.com",
]);

function validateUrl(raw) {
  if (!raw) return false;
  try {
    const url = new URL(raw);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      ALLOWED_HOSTS.has(url.hostname.toLowerCase()) &&
      url.pathname &&
      url.pathname !== "/"
    );
  } catch {
    return false;
  }
}

async function main() {
  const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  const urls = [...new Set(products.map((p) => p.image).filter(validateUrl))];
  // Last-known-good: the committed manifest (on Vercel, the version in the deployed commit).
  const previous = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : { urls: [] };

  console.log(`Probing ${urls.length} image URLs...`);
  const results = await probeAll(urls, {
    onProgress: (checked, total, map) => {
      const dead = [...map.values()].filter((r) => r === "dead").length;
      const unknown = [...map.values()].filter((r) => r === "unknown").length;
      console.log(`  checked ${checked}/${total}: dead ${dead}, unchecked ${unknown}`);
    },
  });
  const decision = decideManifest(urls, results, previous.urls ?? []);
  const { stats } = decision;
  console.log(
    `Probe: ${stats.ok} ok, ${stats.dead} confirmed dead (${stats.newlyDead} new), ${stats.unknown} unchecked after retry`
  );
  if (decision.status === "kept-previous") {
    console.warn(`WARNING dead-image check unreliable, keeping the previous manifest (${decision.urls.length} dead):`);
    for (const reason of decision.reasons) console.warn(`  - ${reason}`);
    console.warn("  Set DEAD_IMAGE_ACCEPT_RUN=1 only after confirming these images are really gone.");
  }
  const accept = process.env.DEAD_IMAGE_ACCEPT_RUN === "1" && decision.status === "kept-previous";
  const finalUrls = accept ? decision.candidateUrls : decision.urls;

  const payload = {
    generatedAt: new Date().toISOString(),
    probed: urls.length,
    deadCount: finalUrls.length,
    status: accept ? "accepted-override" : decision.status,
    reasons: decision.reasons,
    stats,
    urls: finalUrls,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(`Done: ${finalUrls.length} dead URLs → ${outPath}`);

  if (decision.failBuild && process.env.DEAD_IMAGE_ACCEPT_RUN !== "1") {
    console.error(
      `Build stopped: ${finalUrls.length}/${urls.length} catalog images would be hidden as dead. ` +
        "Publishing would remove most products from listings and the sitemap."
    );
    process.exit(1);
  }
  if (ciMode && finalUrls.length > 10) {
    console.error(`CI fail: ${finalUrls.length} dead image URLs (max 10)`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
