/**
 * Locale pages of the site. English is the site; a German page lives under /de/ in the same root
 * layout (<html lang="en">), with its content marked lang="de" and a Content-Language header
 * (next.config.ts). No hreflang and no language redirects in phase 1 (owner, 2026-12-09).
 */
export const LOCALES = {
  de: {
    /** lang attribute on the page content */
    lang: "de",
    /** Intl formatting, JSON-LD inLanguage and the Content-Language header */
    bcp47: "de-DE",
    ogLocale: "de_DE",
    /** Pages, by English counterpart. */
    pages: { coupons: "/de/litbuy-gutscheine" },
  },
} as const;

/** Every locale page path, for the sitemap and the coupon popup suppression. */
export const LOCALE_PAGE_PATHS: string[] = Object.values(LOCALES).flatMap((l) => Object.values(l.pages));
