import siteNavigation from "@/data/site-navigation.json";

/**
 * Public-facing catalog count for SEO, hero, and trust messaging: distinct live items (written at build by
 * generate-card-props), floored to the hundred so the "+" never overstates.
 */
const liveItems = siteNavigation.catalogStats?.liveItems ?? 0;
export const PUBLIC_CATALOG_COUNT = `${(Math.floor(liveItems / 100) * 100).toLocaleString("en-US")}+`;
