import Link from "next/link";
import CouponPageOffer, { type CouponOfferCopy } from "@/components/conversion/CouponPageOffer";
import RegisterLink from "@/components/RegisterLink";
import SchemaScript from "@/components/SchemaScript";
import { SITE_URL } from "@/lib/site";
import {
  DE_COMPARE,
  DE_FAQS,
  DE_FOOTER,
  DE_GALLERY,
  DE_GUTSCHEINE_METADATA,
  DE_GUTSCHEINE_PATH,
  DE_HERO,
  DE_NO_500,
  DE_OFFER_CARD,
  DE_PACK,
  DE_STEPS,
  DE_TRUST,
  DE_WALLET_ALTS,
} from "@/lib/i18n/de/litbuy-gutscheine";
import { LOCALES } from "@/lib/i18n/locales";
import { LITBUY_OFFER_CHECK } from "@/lib/litbuy-coupons-page";
import { buildBreadcrumbSchema, buildFaqSchema } from "@/lib/schema";

const card = DE_OFFER_CARD;

/** German analytics locations: kept apart from /litbuy-coupons (litbuy_coupons_*, coupon_*). */
const OFFER_COPY: CouponOfferCopy = {
  lang: LOCALES.de.lang,
  eyebrow: card.eyebrow,
  big: card.big,
  bigSuffix: card.bigSuffix,
  packLine: card.packLine,
  chips: card.chips,
  chipsLabel: card.chipsLabel,
  inviteLabel: card.inviteLabel,
  copy: card.copy,
  copied: card.copied,
  copiedAnnouncement: card.copiedAnnouncement,
  claim: card.claim,
  stickyText: card.stickyText,
  stickyClaim: card.stickyClaim,
  underCta: (
    <>
      <strong className="text-foreground">{card.underCta}</strong>
      <span className="mt-0.5 block">{card.adLabel}</span>
    </>
  ),
  other: card.other ? (
    <>
      <strong className="text-foreground">{card.other.lead}</strong> {card.other.text}{" "}
      <strong className="tabular-nums text-foreground">{card.other.total}</strong> {card.other.rest}{" "}
      <a href="#coupon-pack" className="font-semibold text-accent hover:underline">
        {card.other.link}
      </a>
    </>
  ) : null,
  locations: {
    offer: "de_gutscheine_offer",
    sticky: "de_gutscheine_sticky",
    heroFunnel: "de_gutscheine_offer",
    stickyFunnel: "de_gutscheine_sticky",
    copy: "de_gutscheine_code_copy",
    pageView: "de_gutscheine",
  },
};

const H2 = "text-xl font-black text-foreground";

export default function LitbuyGutscheinePage() {
  const check = LITBUY_OFFER_CHECK;
  const proofThumb = check.walletImages[0];
  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: DE_GUTSCHEINE_METADATA.h1,
    description: DE_GUTSCHEINE_METADATA.description,
    url: `${SITE_URL}${DE_GUTSCHEINE_PATH}`,
    inLanguage: LOCALES.de.bcp47,
    ...(check.verifiedIso ? { dateModified: check.verifiedIso } : {}),
    isPartOf: { "@type": "WebSite", name: "LitBuy Finds", url: SITE_URL },
  };

  const breadcrumbs = [{ label: DE_FOOTER.breadcrumbHome, href: "/" }, { label: DE_FOOTER.breadcrumbPage }];

  // shortcut: <html lang> stays "en" (one root layout; the header, footer and dock are English), so the
  // German content is marked here; upgrade to a per-locale root layout once German demand is shown (owner, 2026-12-09).
  return (
    <div lang={LOCALES.de.lang}>
      <SchemaScript data={webPage} />
      <SchemaScript data={buildBreadcrumbSchema(breadcrumbs, DE_GUTSCHEINE_PATH)} />
      <SchemaScript data={buildFaqSchema(DE_FAQS)} />
      <nav aria-label={DE_FOOTER.breadcrumbLabel} className="px-4 pt-2 sm:px-6">
        <ol className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-sm text-muted">
          <li>
            <Link href="/" className="hover:text-accent">
              {DE_FOOTER.breadcrumbHome}
            </Link>
          </li>
          <li className="flex items-center gap-2">
            <span className="text-border-strong" aria-hidden>
              /
            </span>
            <span className="font-semibold text-foreground" aria-current="page">
              {DE_FOOTER.breadcrumbPage}
            </span>
          </li>
        </ol>
      </nav>

      <article className="px-4 pb-4 pt-2 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-3xl">
          <section className="overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/10 via-surface to-background p-3 sm:p-10">
            {DE_HERO.eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-accent sm:text-xs sm:tracking-[0.2em]">
                {DE_HERO.eyebrow}
              </p>
            ) : null}
            <h1 className="mt-2 text-[1.6rem] font-black leading-tight tracking-tight sm:mt-3 sm:text-4xl">
              {DE_GUTSCHEINE_METADATA.h1}
            </h1>
            <p className="mt-2 text-[15px] leading-snug text-foreground sm:mt-5 sm:text-base sm:leading-relaxed">
              {DE_HERO.lead.map(([text, bold], i) => (bold ? <strong key={i}>{text}</strong> : text))}
              <span className="hidden sm:inline"> {DE_HERO.leadMore}</span>
            </p>

            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_11rem] lg:items-start lg:gap-5">
              <CouponPageOffer copy={OFFER_COPY} />
              {proofThumb ? (
                <a
                  href="#proof"
                  className="mt-5 hidden overflow-hidden rounded-2xl border border-border lg:block"
                  // same crop as /litbuy-coupons: the "Shipping Coupon(17)" tab and the 40% row
                  style={{ aspectRatio: `${proofThumb.width} / 780` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static proof thumbnail, top crop shown */}
                  <img
                    src={proofThumb.src}
                    width={proofThumb.width}
                    height={proofThumb.height}
                    loading="lazy"
                    decoding="async"
                    alt={DE_WALLET_ALTS[proofThumb.src] ?? ""}
                    className="h-auto w-full"
                  />
                </a>
              ) : null}
            </div>

            {DE_HERO.checkLine && check.verifiedIso ? (
              <p className="mt-4 text-sm text-muted">
                <time dateTime={check.verifiedIso}>{DE_HERO.checkLine}</time>
              </p>
            ) : null}
          </section>

          <section id="coupon-pack" className="mt-12 scroll-mt-24">
            <h2 className={H2}>{DE_PACK.heading}</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface/40">
                    {DE_PACK.columns.map((c) => (
                      <th key={c} className="px-4 py-3 font-bold text-foreground">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DE_PACK.rows.map((row) => (
                    <tr key={row.coupon} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3 text-foreground">{row.coupon}</td>
                      <td className="px-4 py-3 text-muted">{row.qty}</td>
                      <td className="px-4 py-3 text-muted">{row.minimum}</td>
                      <td className="px-4 py-3 text-muted">{row.validity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-3 space-y-1 text-xs leading-relaxed text-muted">
              {DE_PACK.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className={H2}>{DE_NO_500.heading}</h2>
            <p className="mt-3 text-base leading-relaxed text-muted">{DE_NO_500.body}</p>
          </section>

          {DE_COMPARE.rows.length > 0 ? (
            <section className="mt-12">
              <h2 className={H2}>{DE_COMPARE.heading}</h2>
              {DE_COMPARE.body ? <p className="mt-3 text-base leading-relaxed text-muted">{DE_COMPARE.body}</p> : null}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface/40">
                      {DE_COMPARE.columns.map((c) => (
                        <th key={c} className="px-4 py-3 font-bold text-foreground">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DE_COMPARE.rows.map((row) => (
                      <tr key={row.fee} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-3 text-foreground">{row.fee}</td>
                        <td className="px-4 py-3 text-muted">{row.highest}</td>
                        <td className="px-4 py-3 text-muted">{row.forty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section className="mt-12">
            <h2 className={H2}>{DE_STEPS.heading}</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-relaxed text-muted">
              {DE_STEPS.steps.map((step) => (
                <li key={step.lead}>
                  <strong className="text-foreground">{step.lead}</strong> {step.text}
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-12">
            <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5 text-sm leading-relaxed text-muted">
              <h2 className="font-black text-foreground">{DE_TRUST.heading}</h2>
              <p className="mt-2">
                <strong className="text-foreground">Geprüft:</strong> {DE_TRUST.checked}
              </p>
              <p className="mt-2">
                <strong className="text-foreground">Nicht geprüft:</strong> {DE_TRUST.notChecked}
              </p>
            </div>

            {check.walletImages.length > 0 ? (
              <figure id="proof" className="mt-6 scroll-mt-24">
                <p className="text-xs font-semibold text-muted sm:hidden" aria-hidden>
                  {DE_GALLERY.swipeHint}
                </p>
                <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
                  {check.walletImages.map((img, i) => (
                    <a
                      key={img.src}
                      href={img.src}
                      aria-label={DE_GALLERY.openLabel(i + 1, check.walletImages.length)}
                      className="w-[72vw] max-w-[280px] shrink-0 snap-start sm:w-auto"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- static proof screenshots with fixed size */}
                      <img
                        src={img.src}
                        width={img.width}
                        height={img.height}
                        loading="lazy"
                        decoding="async"
                        alt={DE_WALLET_ALTS[img.src] ?? ""}
                        className="h-auto w-full rounded-2xl border border-border"
                      />
                    </a>
                  ))}
                </div>
                {DE_GALLERY.caption ? (
                  <figcaption className="mt-2 text-xs text-muted">{DE_GALLERY.caption}</figcaption>
                ) : null}
              </figure>
            ) : null}
            <div className="mt-5 text-center sm:text-left">
              <RegisterLink
                location="de_gutscheine_proof"
                funnelEvent="coupon_proof_signup_click"
                funnelLocation="de_gutscheine_proof"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black text-background transition hover:opacity-90"
              >
                {card.claim}
              </RegisterLink>
              <p className="mt-1.5 text-[11px] text-muted sm:text-xs">{card.adLabel}</p>
            </div>
          </section>

          <section className="mt-12 border-t border-border pt-10">
            <h2 className={H2}>{DE_FOOTER.faqHeading}</h2>
            <dl className="mt-6 space-y-6">
              {DE_FAQS.map((faq) => (
                <div key={faq.question}>
                  <dt className="font-bold text-foreground">{faq.question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <footer className="mt-12 space-y-4 border-t border-border pt-8 text-sm leading-relaxed text-muted">
            <p className="rounded-2xl border border-border bg-surface/30 px-4 py-3">
              <strong className="text-foreground">{DE_FOOTER.disclosureLead}</strong> {DE_FOOTER.disclosure}
            </p>
            <p lang="en">
              {DE_FOOTER.englishVersion.lead}{" "}
              <Link href={DE_FOOTER.englishVersion.href} className="font-semibold text-accent hover:underline">
                {DE_FOOTER.englishVersion.label}
              </Link>
            </p>
            <ul className="flex flex-wrap gap-2">
              {DE_FOOTER.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-accent hover:text-accent"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </footer>
        </div>
      </article>
    </div>
  );
}
