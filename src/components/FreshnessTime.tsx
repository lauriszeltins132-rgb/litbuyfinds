"use client";

import { useEffect, useState } from "react";
import { formatDatasetAge, formatSyncedTimestamp, getDatasetSyncedIso } from "@/lib/catalog-meta";
import {
  getLatestFindsUpdatedLabel,
  getWeeklyAddedLabel,
  type ContentFreshnessVariant,
} from "@/lib/freshness-dates";

function getFreshnessText(variant: ContentFreshnessVariant, now = new Date()): string {
  switch (variant) {
    case "updated-daily":
      return "Updated daily";
    case "updated-weekly":
      return "Updated weekly";
    case "latest-updated":
      return getLatestFindsUpdatedLabel(now);
    case "weekly-added":
      return getWeeklyAddedLabel(now);
    case "catalog-sync":
      return `Catalog synced ${formatDatasetAge()} · Last sync ${formatSyncedTimestamp()}`;
  }
}

function getDateTimeAttr(variant: ContentFreshnessVariant): string | undefined {
  const now = new Date();
  switch (variant) {
    case "updated-daily":
      return now.toISOString().slice(0, 10);
    case "updated-weekly":
      return now.toISOString();
    case "latest-updated":
      return getDatasetSyncedIso();
    case "weekly-added":
      return now.toISOString();
    case "catalog-sync":
      return getDatasetSyncedIso();
  }
}

// Cached pages carry the server's "N hours ago": keep that text through hydration (no mismatch error),
// then re-render once with the visitor's clock.
export default function FreshnessTime({ variant }: { variant: ContentFreshnessVariant }) {
  const [, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <time dateTime={getDateTimeAttr(variant)} suppressHydrationWarning>
      {getFreshnessText(variant)}
    </time>
  );
}
