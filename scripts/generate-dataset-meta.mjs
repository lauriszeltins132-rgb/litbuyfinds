#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { latestSyncIso } from "./lib/dataset-sync-time.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const datasetPath = path.join(root, "src/data/products.json");
const outDir = path.join(root, "src/generated");
const outFile = path.join(outDir, "dataset-meta.ts");

const logPath = path.join(root, "data/spreadsheet-import-log.json");

// The real spreadsheet sync time from the committed sync log. The file's mtime is only the
// checkout time on a fresh build, which would re-date the catalog at every deploy.
const log = fs.existsSync(logPath) ? JSON.parse(fs.readFileSync(logPath, "utf8")) : null;
const iso = latestSyncIso(log) ?? fs.statSync(datasetPath).mtime.toISOString();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  outFile,
  `// Auto-generated — do not edit manually\nexport const DATASET_SYNCED_ISO = "${iso}";\n`
);
console.log("Dataset meta:", iso);
