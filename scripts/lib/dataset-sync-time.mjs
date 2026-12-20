/** Newest non-dry-run spreadsheet sync in data/spreadsheet-import-log.json, or null. */
export function latestSyncIso(log) {
  const runs = (log?.runs ?? []).filter((run) => !run.dryRun && run.timestamp);
  if (runs.length === 0) return null;
  return runs.map((run) => run.timestamp).sort().at(-1);
}
