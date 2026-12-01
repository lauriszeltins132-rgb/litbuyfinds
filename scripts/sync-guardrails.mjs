/**
 * Guardrails for the weekly spreadsheet sync. Each check is a pure function so it can be
 * unit-tested; spreadsheet-sync-core.mjs calls them and aborts the run (nothing written,
 * non-zero exit) whenever one fails.
 *
 * They exist because of real incidents:
 * - the owner repurposed gid 470997016 ("Trending Now") as the Mobile tab, and the sync kept
 *   importing Mobile rows under the Trending label (tab identity check);
 * - a text-scanning parser borrowed neighbouring names/prices (layout completeness check);
 * - one-off imports treated USD as CNY and converted twice (price checks in
 *   sheet-model-parser.mjs: own $ cell only, $3–$400, ¥/$ between 6.0 and 7.6);
 * - snapshot IDs clashed with catalog IDs (ID assignment check).
 */

/** Minimum share of a tab's blocks that must have name + $ + image read from their own row. */
export const MIN_TAB_COMPLETENESS = 0.7;
/** A single run adding more than this is treated as a sheet restructure, not a normal week. */
export const MAX_NEW_PRODUCTS_PER_RUN = 400;
/** Abort if more than this share of a tab's *new* rows is rejected (and at least MIN_REJECTED). */
export const MAX_TAB_REJECTION_RATE = 0.25;
export const MIN_REJECTED_FOR_RATE_CHECK = 5;

export function normalizeTabName(name) {
  return String(name ?? "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The editor page lists every tab as `[21350203,"[index,0,\"gid\",[{\"1\":[[0,0,\"name\"`.
 * @returns {{ index: number, gid: string, name: string }[]}
 */
export function parseSheetTabs(html) {
  const tabs = [];
  const re =
    /\[21350203,"\[(\d+),0,\\"(\d+)\\",\[\{\\"1\\":\[\[0,0,\\"((?:[^"\\]|\\\\u[0-9a-fA-F]{4}|\\\\\\")*)\\"/g;
  for (const match of html.matchAll(re)) {
    let name = match[3];
    try {
      name = JSON.parse(`"${name.replace(/\\\\u/g, "\\u").replace(/\\\\\\"/g, '\\"')}"`);
    } catch {
      // keep the raw text; the identity check will report it as a mismatch
    }
    if (!tabs.some((tab) => tab.gid === match[2])) {
      tabs.push({ index: Number(match[1]), gid: match[2], name });
    }
  }
  return tabs.sort((a, b) => a.index - b.index);
}

/**
 * Every configured tab must still exist under the same name. Returns the problems found and
 * the sheet tabs the sync does not import (informational).
 */
export function checkTabIdentity(configSheets, sheetTabs) {
  const errors = [];
  if (sheetTabs.length === 0) {
    errors.push("could not read the sheet's tab list (page format changed?)");
    return { errors, untracked: [] };
  }
  const byGid = new Map(sheetTabs.map((tab) => [tab.gid, tab]));
  for (const meta of configSheets) {
    const tab = byGid.get(String(meta.gid));
    if (!tab) {
      errors.push(`${meta.slug}: gid ${meta.gid} no longer exists in the sheet`);
    } else if (normalizeTabName(tab.name) !== normalizeTabName(meta.sheet)) {
      errors.push(
        `${meta.slug}: gid ${meta.gid} is now "${tab.name}", not "${meta.sheet}" (tab repurposed or renamed)`
      );
    }
  }
  const configured = new Set(configSheets.map((meta) => String(meta.gid)));
  const untracked = sheetTabs.filter((tab) => !configured.has(tab.gid));
  return { errors, untracked };
}

/**
 * A tab is only trusted if it parses with one known layout and most blocks carry name, $ and
 * image from their own row. A repurposed or restructured tab fails this.
 */
export function checkTabCompleteness(blocks) {
  const total = blocks.length;
  const complete = blocks.filter((b) => b.name && b.usd != null && b.image).length;
  const layouts = [...new Set(blocks.map((b) => b.layout ?? "standard"))];
  const ratio = total ? complete / total : 0;
  const errors = [];
  if (total === 0) errors.push("no product blocks decoded (format changed?)");
  if (layouts.length > 1) errors.push(`mixed column layouts (${layouts.join(", ")})`);
  if (total > 0 && ratio < MIN_TAB_COMPLETENESS) {
    errors.push(
      `only ${Math.round(ratio * 100)}% of blocks have name + $ + image in their own row (minimum ${Math.round(MIN_TAB_COMPLETENESS * 100)}%)`
    );
  }
  return { total, complete, ratio, layouts, errors };
}

/**
 * Listings that appear in more than one candidate row with a different $ value. Such a listing
 * is skipped (and reported) instead of letting whichever row is parsed first win.
 * @param {{ listingId: string, price: number|null }[]} candidates
 */
export function findPriceConflicts(candidates) {
  const prices = new Map();
  for (const c of candidates) {
    if (!prices.has(c.listingId)) prices.set(c.listingId, new Set());
    prices.get(c.listingId).add(c.price == null ? "null" : Number(c.price).toFixed(2));
  }
  return new Set([...prices].filter(([, set]) => set.size > 1).map(([id]) => id));
}

/**
 * New product IDs: above every existing catalog ID and never equal to an ID used by the
 * Mobile snapshot (an equal ID would force that Mobile product onto an "m"-prefixed URL).
 */
export function assignNewIds(existingIds, reservedIds, count) {
  const taken = new Set([...existingIds, ...reservedIds].map(String));
  let next = Math.max(0, ...existingIds.map(Number).filter(Number.isFinite)) + 1;
  const ids = [];
  while (ids.length < count) {
    if (!taken.has(String(next))) {
      ids.push(String(next));
      taken.add(String(next));
    }
    next += 1;
  }
  return ids;
}

/** Final safety net before writing products.json. */
export function checkCatalogIds(products) {
  const seen = new Set();
  const duplicates = [];
  for (const p of products) {
    if (seen.has(p.id)) duplicates.push(p.id);
    seen.add(p.id);
  }
  return duplicates.length ? [`duplicate product IDs: ${duplicates.slice(0, 10).join(", ")}`] : [];
}

/** Whole-run anomaly limits. */
export function checkRunLimits({ added, perSheet }) {
  const errors = [];
  if (added > MAX_NEW_PRODUCTS_PER_RUN) {
    errors.push(`would add ${added} products (limit ${MAX_NEW_PRODUCTS_PER_RUN}); review the sheet before importing`);
  }
  for (const [slug, s] of Object.entries(perSheet)) {
    const considered = (s.added ?? 0) + (s.failed ?? 0);
    if ((s.failed ?? 0) >= MIN_REJECTED_FOR_RATE_CHECK && considered > 0) {
      const rate = s.failed / considered;
      if (rate > MAX_TAB_REJECTION_RATE) {
        errors.push(
          `${slug}: ${s.failed} of ${considered} new rows rejected (${Math.round(rate * 100)}%, limit ${Math.round(MAX_TAB_REJECTION_RATE * 100)}%)`
        );
      }
    }
  }
  return errors;
}
