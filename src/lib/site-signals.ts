import { getActualCatalogCount } from "./catalog-count";
import { formatDatasetAge, formatSyncedTimestamp, getDatasetSyncedIso } from "./catalog-meta";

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
    totalIndexedLabel: totalIndexed.toLocaleString(),
    updatedAgo: formatDatasetAge(),
    lastSyncLabel: formatSyncedTimestamp(),
    lastSyncIso: getDatasetSyncedIso(),
  };
}
