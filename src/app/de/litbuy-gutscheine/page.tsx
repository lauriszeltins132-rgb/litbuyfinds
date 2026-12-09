import type { Metadata } from "next";
import LitbuyGutscheinePage from "@/components/i18n/LitbuyGutscheinePage";
import { DE_GUTSCHEINE_METADATA, DE_GUTSCHEINE_PATH } from "@/lib/i18n/de/litbuy-gutscheine";
import { LOCALES } from "@/lib/i18n/locales";
import { buildPageMetadata } from "@/lib/seo";

const base = buildPageMetadata({
  title: DE_GUTSCHEINE_METADATA.title,
  description: DE_GUTSCHEINE_METADATA.description,
  path: DE_GUTSCHEINE_PATH,
  image: "https://litbuyfinds.io/banners/litbuy-coupons-og.jpg",
});

// Self canonical only: no hreflang until /litbuy-coupons links back (owner rule, phase 1).
export const metadata: Metadata = {
  ...base,
  openGraph: { ...base.openGraph, locale: LOCALES.de.ogLocale },
};

export default function Page() {
  return <LitbuyGutscheinePage />;
}
