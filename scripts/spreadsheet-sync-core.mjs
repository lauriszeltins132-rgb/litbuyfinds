/**
 * Core spreadsheet sync — import new products only, never modify existing rows.
 */
import {
  SPREADSHEET_SHEETS,
  buildCatalogProduct,
  canonicalLink,
  dedupeByLink,
  fetchSheetHtml,
  isValidProductName,
  loadProducts,
  nameFromImage,
  nextProductId,
  normalizeLitbuyLink,
  normalizeProductName,
  saveProducts,
  validateImportRow,
} from "./spreadsheet-import-shared.mjs";
import { checkBlockPrice, parseSheetModel } from "./sheet-model-parser.mjs";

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

/**
 * @param {object} options
 * @param {boolean} [options.dryRun=false] - parse and report without writing products.json
 * @param {typeof SPREADSHEET_SHEETS} [options.sheets] - subset of tabs to scan
 * @param {number} [options.sheetDelayMs=2000] - pause between sheet fetches
 */
export async function runSpreadsheetSync({
  dryRun = false,
  sheets = SPREADSHEET_SHEETS,
  sheetDelayMs = 2000,
} = {}) {
  const existing = loadProducts();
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
  };

  let idCounter = Number(nextProductId(existing)) - 1;
  const merged = [...existing];
  const pendingProducts = [];

  for (const sheetMeta of sheets) {
    const sheetReport = {
      parsed: 0,
      added: 0,
      duplicates: 0,
      failed: 0,
    };

    try {
      const html = await fetchSheetHtml(sheetMeta.gid);
      const blocks = parseSheetModel(html, sheetMeta.gid);
      // Guardrail: a page that has product links but yields no blocks means the sheet
      // format changed; stop instead of importing whatever a fallback would guess.
      if (blocks.length === 0) {
        throw new Error("no product blocks decoded from sheet model (format changed?)");
      }

      const rows = [];
      for (const block of blocks) {
        if (existingLinks.has(canonicalLink(`https://litbuy.com/product/${block.platform}/${block.listingId}`))) {
          rows.push({ duplicate: true, affiliate_link: block.link });
          continue;
        }
        const { row, reason } = blockToImportRow(block);
        if (reason) {
          sheetReport.failed++;
          report.failed++;
          report.failuresByReason[reason] = (report.failuresByReason[reason] ?? 0) + 1;
          report.rejected.push({ sheet: sheetMeta.slug, cell: `R${block.row}C${block.col}`, listing: block.listingId, reason });
          continue;
        }
        rows.push(row);
      }
      const parsed = dedupeByLink(rows.filter((r) => !r.duplicate));
      sheetReport.duplicates += rows.filter((r) => r.duplicate).length;
      report.duplicatesSkipped += rows.filter((r) => r.duplicate).length;
      sheetReport.parsed = blocks.length;

      for (const row of parsed) {
        const linkKey = canonicalLink(row.affiliate_link);
        if (!linkKey) {
          sheetReport.failed++;
          report.failed++;
          report.failuresByReason.invalid_link =
            (report.failuresByReason.invalid_link ?? 0) + 1;
          continue;
        }

        if (existingLinks.has(linkKey)) {
          sheetReport.duplicates++;
          report.duplicatesSkipped++;
          continue;
        }

        const validation = validateImportRow(row);
        if (!validation.ok) {
          sheetReport.failed++;
          report.failed++;
          report.failuresByReason[validation.reason] =
            (report.failuresByReason[validation.reason] ?? 0) + 1;
          continue;
        }

        idCounter += 1;
        const product = buildCatalogProduct(
          row,
          sheetMeta,
          String(idCounter)
        );
        pendingProducts.push(product);
        existingLinks.add(linkKey);
        sheetReport.added++;
        report.added++;
      }
    } catch (error) {
      sheetReport.error = error.message;
      report.sheetErrors.push(`${sheetMeta.slug}: ${error.message}`);
    }

    report.perSheet[sheetMeta.slug] = sheetReport;

    if (sheetDelayMs > 0 && sheets.indexOf(sheetMeta) < sheets.length - 1) {
      await sleep(sheetDelayMs);
    }
  }

  // Guardrail: never write a partial import. If any tab failed, nothing is saved and the
  // caller exits non-zero so the scheduled run shows up as failed.
  if (report.sheetErrors.length > 0) {
    report.aborted = true;
  }

  if (report.added > 0 && !dryRun && !report.aborted) {
    merged.push(...pendingProducts);
    saveProducts(merged);
    report.newProducts = pendingProducts.map((p) => ({
      id: p.id,
      name: p.product_name,
      price: p.price,
      category_slug: p.category_slug,
      affiliate_link: p.affiliate_link,
      image: p.image || "",
    }));
  } else if (dryRun && report.added > 0) {
    report.newProducts = pendingProducts.map((p) => ({
      id: "(pending)",
      name: p.product_name,
      price: p.price,
      category_slug: p.category_slug,
      affiliate_link: p.affiliate_link,
      image: p.image || "",
    }));
  }

  report.catalogTotalAfter = dryRun ? existing.length + report.added : merged.length;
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
    lines.push(`  ABORTED: nothing written. Sheet errors: ${report.sheetErrors.join("; ")}`);
  }

  if (Object.keys(report.failuresByReason).length > 0) {
    lines.push(`  Failure reasons: ${JSON.stringify(report.failuresByReason)}`);
  }

  lines.push("  Per sheet:");
  for (const [slug, stats] of Object.entries(report.perSheet)) {
    lines.push(
      `    ${slug}: parsed=${stats.parsed} added=${stats.added} duplicates=${stats.duplicates} failed=${stats.failed}${stats.error ? ` error=${stats.error}` : ""}`
    );
  }

  if (report.newProducts?.length) {
    lines.push("  New products (name | price | category | link):");
    for (const p of report.newProducts) {
      lines.push(`    ${p.name} | ${p.price == null ? "-" : "$" + p.price} | ${p.category_slug} | ${p.affiliate_link}`);
    }
  }

  return lines.join("\n");
}
