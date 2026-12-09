import type { Metadata } from "next";
import LitbuyGutscheinePage from "@/components/i18n/LitbuyGutscheinePage";
import { DE_GUTSCHEINE_METADATA, DE_GUTSCHEINE_PATH } from "@/lib/i18n/de/litbuy-gutscheine";
import { LOCALES } from "@/lib/i18n/locales";
import { buildPageMetadata } from "@/lib/seo";

// German twin of the EN coupon banner; the EN banner text is not verified, so it is not reused here.
const OG_IMAGE = {
  url: "https://litbuyfinds.io/banners/litbuy-gutscheine-og.jpg",
  width: 1200,
  height: 630,
  alt: "LitBuy Gutschein: 40 % auf den Versand mit Einladungscode SMKS",
  type: "image/jpeg",
};

const base = buildPageMetadata({
  title: DE_GUTSCHEINE_METADATA.title,
  description: DE_GUTSCHEINE_METADATA.description,
  path: DE_GUTSCHEINE_PATH,
  image: OG_IMAGE.url,
});

// Self canonical only: no hreflang until /litbuy-coupons links back (owner rule, phase 1).
export const metadata: Metadata = {
  ...base,
  openGraph: { ...base.openGraph, locale: LOCALES.de.ogLocale, images: [OG_IMAGE] },
  twitter: { ...base.twitter, images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }] },
};

export default function Page() {
  return <LitbuyGutscheinePage />;
}
