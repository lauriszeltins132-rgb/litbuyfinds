/**
 * Core spreadsheet sync — import new products only, never modify existing rows.
 */
import {
  SPREADSHEET_SHEETS,
  buildCatalogProduct,
  canonicalLink,
  fetchSheetHtml,
  isValidProductName,
  ROOT,
  loadProducts,
  nameFromImage,
  normalizeLitbuyLink,
  normalizeProductName,
  saveProducts,
  validateImportRow,
} from "./spreadsheet-import-shared.mjs";
import fs from "fs";
import path from "path";
import { checkBlockPrice, parseSheetModel } from "./sheet-model-parser.mjs";
import {
  assignNewIds,
  checkCatalogIds,
  checkRunLimits,
  checkTabCompleteness,
  checkTabIdentity,
  findPriceConflicts,
  parseSheetTabs,
} from "./sync-guardrails.mjs";

/**
 * Turn one parsed sheet block into an import row. Every field comes from the block's own
 * row (see sheet-model-parser.mjs). Returns { row } or { reason } when a guardrail rejects it.
 */
export function blockToImportRow(block) {
  // Embedded pictures (no image URL) cannot be shown on the site: skip quietly.
  if (!block.image) return { reason: "missing_image" };
  const { price, issue } = checkBlockPrice(block);
  if (issue) return { reason: issue };

  let name = normalizeProductName(block.name);
  // A bare number or a section header in the name cell is not a product name.
  if (/^[\d.,\s$¥]+$/.test(name) || /monthly popular|⬇|⭐/i.test(name)) name = "";
  if (!isValidProductName(name)) name = normalizeProductName(nameFromImage(block.image || ""));
  if (!isValidProductName(name) || /photoroom|^image\b|^open\d|pcitem|^\d+$/i.test(name)) {
    return { reason: "invalid_name" };
  }

  return {
    row: {
      product_name: name,
      price,
      affiliate_link: normalizeLitbuyLink(
        `https://litbuy.com/product/${block.platform}/${block.listingId}?inviteCode=SMKS`
      ),
      image: block.image,
      qc_link: block.qc,
    },
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** IDs used by the Mobile snapshot (spreadsheet-mobile-priority.json); never reuse them. */
function loadMobileSnapshotIds() {
  try {
    const file = path.join(ROOT, "src", "data", "spreadsheet-mobile-priority.json");
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    return (data.products ?? []).map((p) => String(p.id));
  } catch {
    return [];
  }
}

/**
 * @param {object} options
 * @param {boolean} [options.dryRun=false] - parse and report without writing products.json
 * @param {typeof SPREADSHEET_SHEETS} [options.sheets] - subset of tabs to scan
 * @param {number} [options.sheetDelayMs=2000] - pause between sheet fetches
 * @param {(gid: string) => Promise<string>} [options.fetchHtml] - injectable for tests
 */
export async function runSpreadsheetSync({
  dryRun = false,
  sheets = SPREADSHEET_SHEETS,
  sheetDelayMs = 2000,
  fetchHtml = fetchSheetHtml,
  existingProducts,
  mobileSnapshotIds,
} = {}) {
  const existing = existingProducts ?? loadProducts();
  const existingLinks = new Set(
    existing.map((product) => canonicalLink(product.affiliate_link))
  );

  const report = {
    dryRun,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    added: 0,
    duplicatesSkipped: 0,
    failed: 0,
    failuresByReason: {},
    perSheet: {},
    catalogTotalBefore: existing.length,
    catalogTotalAfter: existing.length,
    newProducts: [],
    rejected: [],
    sheetErrors: [],
    tabCheck: null,
    aborted: false,
  };

  const reject = (sheetReport, sheetSlug, block, reason) => {
    sheetReport.failed++;
    report.failed++;
    report.failuresByReason[reason] = (report.failuresByReason[reason] ?? 0) + 1;
    report.rejected.push({
      sheet: sheetSlug,
      cell: block ? `R${block.row}C${block.col}` : "",
      listing: block?.listingId ?? "",
      reason,
    });
  };

  /** @type {{ row: object, sheetMeta: object, block: object, sheetReport: object }[]} */
  const candidates = [];
  const htmlCache = new Map();

  for (const sheetMeta of sheets) {
    const sheetReport = { parsed: 0, added: 0, duplicates: 0, failed: 0 };
    report.perSheet[sheetMeta.slug] = sheetReport;

    try {
      const html = await fetchHtml(sheetMeta.gid);
      htmlCache.set(sheetMeta.gid, html);

      // Guardrail 1: every configured tab still exists under the same name (checked once,
      // from the first page fetched; every editor page lists all tabs).
      if (!report.tabCheck) {
        report.tabCheck = checkTabIdentity(sheets, parseSheetTabs(html));
        if (report.tabCheck.errors.length > 0) {
          report.sheetErrors.push(...report.tabCheck.errors.map((e) => `tab check: ${e}`));
          break;
        }
      }

      const blocks = parseSheetModel(html, sheetMeta.gid);
      sheetReport.parsed = blocks.length;

      // Guardrail 2: one known layout, and name + $ + image read from each block's own row.
      const completeness = checkTabCompleteness(blocks);
      sheetReport.completeness = Math.round(completeness.ratio * 100);
      if (completeness.errors.length > 0) {
        throw new Error(completeness.errors.join("; "));
      }

      for (const block of blocks) {
        const linkKey = canonicalLink(
          `https://litbuy.com/product/${block.platform}/${block.listingId}`
        );
        if (existingLinks.has(linkKey)) {
          sheetReport.duplicates++;
          report.duplicatesSkipped++;
          continue;
        }
        const { row, reason } = blockToImportRow(block);
        if (reason) {
          reject(sheetReport, sheetMeta.slug, block, reason);
          continue;
        }
        const validation = validateImportRow(row);
        if (!validation.ok) {
          reject(sheetReport, sheetMeta.slug, block, validation.reason);
          continue;
        }
        candidates.push({ row, sheetMeta, block, sheetReport, linkKey });
      }
    } catch (error) {
      sheetReport.error = error.message;
      report.sheetErrors.push(`${sheetMeta.slug}: ${error.message}`);
    }

    if (sheetDelayMs > 0 && sheets.indexOf(sheetMeta) < sheets.length - 1) {
      await sleep(sheetDelayMs);
    }
  }

  // Guardrail 3: a listing offered at two different prices is skipped, not guessed.
  const conflicts = findPriceConflicts(
    candidates.map((c) => ({ listingId: c.linkKey, price: c.row.price }))
  );
  const accepted = [];
  const acceptedLinks = new Set();
  for (const c of candidates) {
    if (conflicts.has(c.linkKey)) {
      reject(c.sheetReport, c.sheetMeta.slug, c.block, "price_conflict_between_rows");
      continue;
    }
    if (acceptedLinks.has(c.linkKey)) {
      // Same listing on another tab with the same price: first tab wins (config order).
      c.sheetReport.duplicates++;
      report.duplicatesSkipped++;
      continue;
    }
    acceptedLinks.add(c.linkKey);
    accepted.push(c);
  }

  // Guardrail 4: IDs above every catalog ID and never equal to a Mobile snapshot ID.
  const ids = assignNewIds(
    existing.map((p) => p.id),
    mobileSnapshotIds ?? loadMobileSnapshotIds(),
    accepted.length
  );
  const pendingProducts = accepted.map((c, i) => {
    c.sheetReport.added++;
    return buildCatalogProduct(c.row, c.sheetMeta, ids[i]);
  });
  report.added = pendingProducts.length;

  // Guardrail 5: whole-run limits and a final duplicate-ID check.
  const limitErrors = [
    ...checkRunLimits({ added: report.added, perSheet: report.perSheet }),
    ...checkCatalogIds([...existing, ...pendingProducts]),
  ];
  report.sheetErrors.push(...limitErrors);

  // Never write a partial or suspicious import: any error above aborts the whole run and the
  // caller exits non-zero, so the scheduled GitHub Action shows as failed.
  report.aborted = report.sheetErrors.length > 0;

  report.newProducts = pendingProducts.map((p) => ({
    id: dryRun ? `(${p.id})` : p.id,
    name: p.product_name,
    price: p.price,
    category_slug: p.category_slug,
    sheet: p.sheet,
    affiliate_link: p.affiliate_link,
    image: p.image || "",
  }));

  if (!dryRun && !report.aborted && pendingProducts.length > 0) {
    saveProducts([...existing, ...pendingProducts]);
  }

  report.catalogTotalAfter = report.aborted
    ? existing.length
    : existing.length + pendingProducts.length;
  report.finishedAt = new Date().toISOString();

  return report;
}

export function formatSyncReport(report) {
  const lines = [
    `Spreadsheet sync ${report.dryRun ? "(dry run) " : ""}report`,
    `  Started:  ${report.startedAt}`,
    `  Finished: ${report.finishedAt}`,
    `  Added: ${report.added}`,
    `  Duplicates skipped: ${report.duplicatesSkipped}`,
    `  Failed: ${report.failed}`,
    `  Catalog: ${report.catalogTotalBefore} → ${report.catalogTotalAfter}`,
  ];

  if (report.aborted) {
    lines.push("  ABORTED: nothing written. Problems:");
    for (const e of report.sheetErrors) lines.push(`    - ${e}`);
  }

  if (report.tabCheck?.untracked?.length) {
    lines.push(
      `  Sheet tabs not imported (info): ${report.tabCheck.untracked.map((t) => `${t.name} [${t.gid}]`).join(", ")}`
    );
  }

  if (Object.keys(report.failuresByReason).length > 0) {
    lines.push(`  Failure reasons: ${JSON.stringify(report.failuresByReason)}`);
  }

  lines.push("  Per sheet:");
  for (const [slug, stats] of Object.entries(report.perSheet)) {
    lines.push(
      `    ${slug}: parsed=${stats.parsed} complete=${stats.completeness ?? "-"}% added=${stats.added} duplicates=${stats.duplicates} failed=${stats.failed}${stats.error ? ` error=${stats.error}` : ""}`
    );
  }

  if (report.newProducts?.length) {
    lines.push("  New products (id | name | price | category | link):");
    for (const p of report.newProducts) {
      lines.push(`    ${p.id} | ${p.name} | ${p.price == null ? "-" : "$" + p.price} | ${p.category_slug} | ${p.affiliate_link}`);
    }
  }

  if (report.rejected?.length) {
    lines.push("  Rejected rows (tab | cell | listing | reason):");
    for (const r of report.rejected.slice(0, 200)) {
      lines.push(`    ${r.sheet} | ${r.cell} | ${r.listing} | ${r.reason}`);
    }
  }

  return lines.join("\n");
}
