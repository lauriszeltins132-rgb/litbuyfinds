import siteNavigation from "@/data/site-navigation.json";

/**
 * Public-facing catalog count for SEO, hero, and trust messaging: distinct live items (written at build by
 * generate-card-props), floored to the hundred so the "+" never overstates.
 */
const liveItems = siteNavigation.catalogStats?.liveItems ?? 0;
/** Exact distinct live items, for structured data (same source as the public label). */
export const PUBLIC_LIVE_ITEMS = liveItems;
export const PUBLIC_CATALOG_COUNT = `${(Math.floor(liveItems / 100) * 100).toLocaleString("en-US")}+`;

/** Distinct live listings with a QC link, floored to the ten (same build-time source). */
const liveQcItems = siteNavigation.catalogStats?.withQc ?? 0;
export const PUBLIC_QC_COUNT = `${(Math.floor(liveQcItems / 10) * 10).toLocaleString("en-US")}+`;
