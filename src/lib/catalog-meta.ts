import { DATASET_SYNCED_ISO } from "@/generated/dataset-meta";

const DATASET_SYNCED_AT = new Date(DATASET_SYNCED_ISO);

export function getDatasetSyncedAt(): Date {
  return DATASET_SYNCED_AT;
}

export function getDatasetSyncedIso(): string {
  return DATASET_SYNCED_ISO;
}

/** Date of the last spreadsheet sync, e.g. "Dec 1, 2026". Pages are built ahead of time, so a relative "N hours ago" would be wrong by the time anyone reads it. */
export function formatDatasetDate(date = DATASET_SYNCED_AT): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function formatSyncedTimestamp(date = DATASET_SYNCED_AT): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}
