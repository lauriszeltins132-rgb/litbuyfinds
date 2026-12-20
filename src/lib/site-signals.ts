import { getActualCatalogCount } from "./catalog-count";
import { PUBLIC_CATALOG_COUNT } from "./catalog-count-public";
import { formatDatasetDate, formatSyncedTimestamp, getDatasetSyncedIso } from "./catalog-meta";

export type LiveSiteSignals = {
  totalIndexed: number;
  totalIndexedLabel: string;
  updatedAgo: string;
  lastSyncLabel: string;
  lastSyncIso: string;
};

export function getLiveSiteSignals(): LiveSiteSignals {
  const totalIndexed = getActualCatalogCount();

  return {
    totalIndexed,
    // Same live distinct count as every other public claim (rows double-count items).
    totalIndexedLabel: PUBLIC_CATALOG_COUNT,
    updatedAgo: formatDatasetDate(),
    lastSyncLabel: formatSyncedTimestamp(),
    lastSyncIso: getDatasetSyncedIso(),
  };
}
