import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import CouponPageOffer from "@/components/conversion/CouponPageOffer";
import RegisterLink from "@/components/RegisterLink";
import SchemaScript from "@/components/SchemaScript";
import {
  LITBUY_COUPONS_CTA,
  LITBUY_COUPONS_DISCOVERY_LINKS,
  LITBUY_COUPONS_INTERNAL_LINKS,
  LITBUY_COUPONS_METADATA,
  LITBUY_COUPONS_OFFER,
  LITBUY_COUPONS_PAGE_OFFER,
  LITBUY_COUPONS_PATH,
  LITBUY_COUPON_SIGNUP_URL,
  LITBUY_INVITE_CODE,
  LITBUY_OFFER_CHECK,
  getLitbuyCheckLine,
  getLitbuyCouponRows,
  getLitbuyFixedCouponTotal,
  getLitbuyQualifyBands,
  getLitbuyCouponsFaqs,
  getLitbuyCouponsLastUpdated,
  getLitbuyCouponsTrustSignals,
} from "@/lib/litbuy-coupons-page";
import {
  buildAgentCouponWebPageSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "@/lib/schema";

export default function LitbuyCouponsPage() {
  const verifiedDate = getLitbuyCouponsLastUpdated();
  const checkLine = getLitbuyCheckLine();
  const packTotal = getLitbuyFixedCouponTotal();
  const qualifyBands = getLitbuyQualifyBands();
  const check = LITBUY_OFFER_CHECK;
  const packCount = check.walletCount ?? 0;
  const proofThumb = check.walletImages[0];
  const couponRows = getLitbuyCouponRows();
  const faqs = getLitbuyCouponsFaqs();
  const trustSignals = getLitbuyCouponsTrustSignals();
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: LITBUY_COUPONS_METADATA.h1 },
  ];

  return (
    <>
      <SchemaScript
        data={buildAgentCouponWebPageSchema({
          name: LITBUY_COUPONS_METADATA.h1,
          description: LITBUY_COUPONS_METADATA.description,
          path: LITBUY_COUPONS_PATH,
          couponUrl: LITBUY_COUPONS_CTA.url,
          offerHeadline: LITBUY_COUPONS_PAGE_OFFER.headline,
          offerDescription: LITBUY_COUPONS_CTA.description,
        })}
      />
      <SchemaScript data={buildBreadcrumbSchema(breadcrumbs, LITBUY_COUPONS_PATH)} />
      <SchemaScript data={buildFaqSchema(faqs)} />

      <Breadcrumbs items={breadcrumbs} currentPath={LITBUY_COUPONS_PATH} compact />

      <article className="px-4 py-4 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-3xl">
          {/* Hero — Best LitBuy Coupon */}
          <section className="overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/10 via-surface to-background p-4 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Best LitBuy coupon
              {verifiedDate && check.accountConfirmedNewWithSmks ? ` · tested ${verifiedDate}` : ""}
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:mt-3 sm:text-4xl">
              {LITBUY_COUPONS_METADATA.h1}
            </h1>
            <p className="mt-2 text-[15px] leading-snug text-foreground sm:mt-5 sm:text-base sm:leading-relaxed">
              We tested LitBuy coupon code <strong>{LITBUY_INVITE_CODE}</strong> on a brand-new
              account: <strong>{packCount} shipping coupons</strong>, including{" "}
              <strong>40% off shipping</strong>.
              <span className="hidden sm:inline">
                {" "}
                Here&apos;s exactly what landed in the wallet, with the original screenshots.
              </span>
            </p>

            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_11rem] lg:items-start lg:gap-5">
              <CouponPageOffer />
              {proofThumb ? (
                <a
                  href="#proof"
                  aria-label="See the original wallet screenshots"
                  className="mt-5 hidden overflow-hidden rounded-2xl border border-border lg:block"
                  // crop at y=780 (natural px): the "Shipping Coupon(17)" tab, the $1.76 row and the 40% row all fit
                  style={{ aspectRatio: `${proofThumb.width} / 780` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static proof thumbnail, top crop shown */}
                  <img
                    src={proofThumb.src}
                    width={proofThumb.width}
                    height={proofThumb.height}
                    loading="lazy"
                    decoding="async"
                    alt="LitBuy wallet showing Shipping Coupon (17) and the 40% off shipping coupon"
                    className="h-auto w-full"
                  />
                </a>
              ) : null}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-muted">
              Community coupon and shipping updates are also posted in the{" "}
              <Link href="/litbuy-discord" className="font-semibold text-accent hover:underline">
                LitBuy Discord
              </Link>
              .
            </p>

            {packTotal && packCount ? (
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { big: String(packCount), small: "shipping coupons (incl. the 40% coupon)" },
                  { big: packTotal.total, small: `in ${packTotal.qty} fixed-value coupons` },
                  { big: "30 days", small: "to use the 40% coupon" },
                ].map((tile) => (
                  <div
                    key={tile.small}
                    className="rounded-2xl border border-accent/35 bg-background/70 px-2 py-3 text-center sm:px-4 sm:py-4"
                  >
                    <p className="text-xl font-black tracking-tight text-accent sm:text-3xl">{tile.big}</p>
                    <p className="mt-1 text-[11px] font-bold uppercase leading-tight tracking-wide text-muted sm:text-xs">
                      {tile.small}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Matches LitBuy&apos;s official new-user offer:{" "}
              <strong className="text-foreground">
                {packCount} shipping coupons, including 40% off shipping
              </strong>
              .{" "}
              <a href="#coupon-pack" className="font-semibold text-accent hover:underline">
                See every coupon and minimum →
              </a>
            </p>
            <p className="mt-3 text-sm font-bold text-foreground">
              LitBuy coupon / invite code:{" "}
              <span className="rounded-md bg-accent/15 px-2 py-0.5 font-black text-accent">
                {LITBUY_INVITE_CODE}
              </span>
            </p>
            {check.accountConfirmedNewWithSmks && verifiedDate && check.verifiedIso ? (
              <p className="mt-3 text-sm text-muted">
                <strong className="text-foreground">
                  Verified <time dateTime={check.verifiedIso}>{verifiedDate}</time>
                </strong>{" "}
                on a new {LITBUY_INVITE_CODE} account ·{" "}
                <a href="#proof" className="font-semibold text-accent hover:underline">
                  See screenshots ↓
                </a>
              </p>
            ) : checkLine && check.verifiedIso ? (
              <p className="mt-3 text-sm text-muted">
                <time dateTime={check.verifiedIso}>{checkLine}</time>
              </p>
            ) : null}
            <div className="mt-8">
              <RegisterLink
                location="litbuy_coupons_hero"
                funnelEvent="coupon_hero_signup_click"
                funnelLocation="coupon_hero_button"
                className="inline-flex items-center justify-center rounded-full bg-accent px-8 py-4 text-sm font-black text-background transition hover:opacity-90"
              >
                {LITBUY_COUPONS_PAGE_OFFER.ctaLabel}
              </RegisterLink>
            </div>
          </section>

          {/* Affiliate disclosure */}
          <p className="mt-6 rounded-2xl border border-border bg-surface/30 px-4 py-3 text-sm leading-relaxed text-muted">
            <strong className="text-foreground">Independent site.</strong> LitBuy Finds isn&apos;t
            run by LitBuy. {LITBUY_INVITE_CODE} is our referral code: if you register with it,
            LitBuy may reward us.
          </p>

          {/* Trust signals */}
          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {trustSignals.map((signal) => (
              <li
                key={signal}
                className="flex items-start gap-2 rounded-xl border border-border/80 bg-surface/30 px-4 py-3 text-sm text-muted"
              >
                <span className="text-accent" aria-hidden>
                  ✓
                </span>
                {signal}
              </li>
            ))}
          </ul>

          {/* Promo + proof (file 23 §3) */}
          {verifiedDate && check.accountConfirmedNewWithSmks && packTotal && packCount ? (
            <section className="mt-12">
              <h2 className="text-xl font-black text-foreground">
                What our {LITBUY_INVITE_CODE} sign-up received
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    title: "40% off your shipping",
                    body: "A 40% international shipping coupon with no minimum shipping fee, valid for 30 days. Shipping is often the biggest cost of a haul, so this is the coupon to plan your first parcel around.",
                  },
                  {
                    title: "Coupons for small and big hauls",
                    body: `${packTotal.qty} fixed-value shipping coupons worth ${packTotal.total} in total, from $1.76 to $106.02. Each unlocks at its own minimum shipping fee, from $0 to $883.33. Bigger parcels unlock bigger coupons.`,
                  },
                  {
                    title: "Ready in your wallet",
                    body: `All ${packCount} coupons, including the 40% coupon, appeared in ${check.walletMenuPath ?? "your LitBuy coupon wallet"} on registration day. Nothing to hunt for later.`,
                  },
                ].map((card) => (
                  <div key={card.title} className="rounded-2xl border border-accent/30 bg-accent/5 p-4">
                    <p className="font-black text-foreground">{card.title}</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
                  </div>
                ))}
              </div>
              <h3 id="proof" className="mt-8 scroll-mt-24 text-base font-black text-foreground">
                Original screenshots from our test account
              </h3>
              {check.walletImages.length > 0 ? (
                <figure className="mt-4">
                  <p className="text-xs font-semibold text-muted sm:hidden" aria-hidden>
                    Swipe to see all {check.walletImages.length} screenshots →
                  </p>
                  <div className="-mx-4 mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
                    {check.walletImages.map((img, i) => (
                      <a
                        key={img.src}
                        href={img.src}
                        aria-label={`Open screenshot ${i + 1} of ${check.walletImages.length} at full size`}
                        className="w-[72vw] max-w-[280px] shrink-0 snap-start sm:w-auto"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- static proof screenshots with fixed size */}
                        <img
                          src={img.src}
                          width={img.width}
                          height={img.height}
                          loading="lazy"
                          decoding="async"
                          alt={img.alt}
                          className="h-auto w-full rounded-2xl border border-border"
                        />
                      </a>
                    ))}
                  </div>
                  {check.galleryCaption ? (
                    <figcaption className="mt-2 text-xs text-muted">{check.galleryCaption}</figcaption>
                  ) : null}
                </figure>
              ) : null}
              <div className="mt-5 text-center sm:text-left">
                <RegisterLink
                  location="litbuy_coupons_proof"
                  funnelEvent="coupon_proof_signup_click"
                  funnelLocation="coupon_proof"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-black text-background transition hover:opacity-90"
                >
                  Claim your 40% shipping coupon
                </RegisterLink>
                <p className="mt-2 text-xs text-muted">
                  Register with code {LITBUY_INVITE_CODE} · check your own wallet right after sign-up.
                </p>
              </div>
            </section>
          ) : null}

          {/* What are LitBuy coupons */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              What are LitBuy coupons?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              LitBuy coupons are registration and checkout discounts for shoppers
              who buy Weidian and Taobao finds through the LitBuy agent. The main
              offer tracked on this LitBuy coupons page is a new-user pack of
              shipping coupons (17 in our December 2026 test: a 40% coupon plus
              $409.89 in fixed-value coupons) when you register through our link.
              Product prices on{" "}
              <Link href="/litbuy-finds" className="font-semibold text-accent hover:underline">
                LitBuy Finds
              </Link>{" "}
              stay separate — coupons mainly reduce fees and freight on your haul.
            </p>
          </section>

          {/* How coupon codes work */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              How LitBuy coupon codes work
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Most value comes from registering with a verified referral / invite
              link rather than pasting random blog codes. After signup, welcome
              coupons land in your LitBuy wallet and shipping discounts apply when
              you submit an international parcel. Always confirm the live total on
              LitBuy checkout — if a third-party “promo code” does not appear, it
              is usually expired.
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Prefer browsing first? Open the{" "}
              <Link href="/litbuy-spreadsheet" className="font-semibold text-accent hover:underline">
                LitBuy Spreadsheet
              </Link>{" "}
              hub or{" "}
              <Link href="/latest-finds" className="font-semibold text-accent hover:underline">
                Latest LitBuy finds
              </Link>
              , shortlist products, then claim the coupon before you pay shipping.
            </p>
          </section>

          {/* Shipping discounts */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              LitBuy shipping discounts
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Eligible new accounts can unlock up to{" "}
              <strong className="text-foreground">40% off international shipping</strong>{" "}
              through the registration offer on this page. Final freight still
              depends on weight, volumetric size, line, and destination — so treat
              the percentage as a checkout discount, not a flat fee. Pair the
              shipping coupon with lighter finds when testing your first haul, and
              see our{" "}
              <Link href="/how-to-save-on-shipping" className="font-semibold text-accent hover:underline">
                shipping savings guide
              </Link>{" "}
              for haul tips.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Is the LitBuy 40% Off Coupon for Products or Shipping?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              The current verified new-user offer is up to 40% off eligible
              international shipping. It is not a discount on the item price you
              see in the catalog. A product keeps its listed price; when the
              offer applies, the percentage reduces the freight line for an
              eligible new account.
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted">
              How much you actually save depends on the destination, the parcel
              weight, the shipping line you pick, and whether the account
              qualifies. It is not promised on every shipment, and it is not a
              permanent rate. Open LitBuy checkout and confirm the live shipping
              total before you pay.
            </p>
          </section>

          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Does LitBuy Offer Free Shipping Coupons?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              We do not list a blanket free-shipping coupon, and there is no
              verified offer that makes every parcel free. The current new-user
              offer we can confirm is up to 40% off eligible international
              shipping. It is one of the {packCount} shipping coupons a new account
              received in our test.
              {check.pack.length > 0 ? (
                <>
                  {" "}
                  See the{" "}
                  <a href="#coupon-pack" className="font-semibold text-accent hover:underline">
                    breakdown below
                  </a>
                  .
                </>
              ) : null}
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted">
              What you pay to ship still depends on the parcel and the shipping
              line you choose. Coupons can lower that freight total, but they do
              not replace it. Check the live shipping price and any coupon value
              on LitBuy checkout before you submit the parcel.
            </p>
          </section>

          {/* Agent coupon updates */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Agent coupon updates
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              LitBuy promotions can change by season and account type. We re-check
              the offer on a new account and update the table only after a check;
              the last check date is shown above. Rows we couldn&apos;t confirm are
              marked &quot;Check at checkout&quot;. For community shipping and coupon
              chatter, check the{" "}
              <Link href="/litbuy-discord" className="font-semibold text-accent hover:underline">
                LitBuy Discord
              </Link>{" "}
              page as well.
            </p>
          </section>

          {/* Current working coupon */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Current working LitBuy coupon
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Register a new LitBuy account through the button below to claim the
              working LitBuy coupon:{" "}
              <strong className="text-foreground">40% off international shipping</strong> plus{" "}
              <strong className="text-foreground">16 more shipping coupons</strong> (see the
              breakdown below).{" "}
              {verifiedDate
                ? `This is the referral offer whose coupon wallet we last checked on ${verifiedDate}, not a third-party code generator.`
                : "This is our referral offer, not a third-party code generator."}
            </p>
            <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/5 p-5">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="text-2xl font-black text-accent sm:text-3xl">
                  {LITBUY_COUPONS_OFFER.shippingDiscount}
                </p>
                <p className="text-2xl font-black text-accent sm:text-3xl">{packCount} coupons</p>
              </div>
              <p className="mt-2 text-lg font-black text-foreground">
                {LITBUY_COUPONS_PAGE_OFFER.headline}
              </p>
              <p className="mt-2 text-sm text-muted">
                {LITBUY_COUPONS_CTA.description}
              </p>
              <RegisterLink
                location="litbuy_coupons_current"
                funnelEvent="coupon_mid_signup_click"
                funnelLocation="coupon_mid"
                className="mt-4 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-bold text-background hover:opacity-90"
              >
                Open LitBuy registration →
              </RegisterLink>
            </div>
          </section>

          {/* Verified coupon breakdown — renders only from a recorded check */}
          {verifiedDate && check.pack.length > 0 ? (
            <section id="coupon-pack" className="mt-12">
              <h2 className="text-xl font-black text-foreground">
                What&apos;s inside the new-user coupon pack
              </h2>
              {check.packIntro ? (
                <p className="mt-3 text-base leading-relaxed text-muted">{check.packIntro}</p>
              ) : null}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <caption className="px-4 pt-3 text-left text-xs font-bold uppercase tracking-wide text-muted">
                    Coupons in the wallet ({verifiedDate}
                    {check.currency ? `, ${check.currency}` : ""})
                  </caption>
                  <thead>
                    <tr className="border-b border-border bg-surface/40">
                      <th className="px-4 py-3 font-bold text-foreground">Coupon</th>
                      <th className="px-4 py-3 font-bold text-foreground">Qty</th>
                      <th className="px-4 py-3 font-bold text-foreground">Minimum shipping fee</th>
                      <th className="px-4 py-3 font-bold text-foreground">Valid until (UTC+8)</th>
                      <th className="px-4 py-3 font-bold text-foreground">Date visible in screenshot</th>
                    </tr>
                  </thead>
                  <tbody>
                    {check.pack.map((row) => (
                      <tr key={row.coupon} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-3 text-foreground">{row.coupon}</td>
                        <td className="px-4 py-3 text-muted">{row.qty}</td>
                        <td className="px-4 py-3 text-muted">{row.minimum}</td>
                        <td className="px-4 py-3 text-muted">{row.validity}</td>
                        <td className="px-4 py-3 text-muted">{row.dateVisible}</td>
                      </tr>
                    ))}
                    {packTotal ? (
                      <tr className="bg-surface/40 font-bold text-foreground">
                        <td className="px-4 py-3">Fixed coupons seen</td>
                        <td className="px-4 py-3">{packTotal.qty}</td>
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3">Total {packTotal.total}</td>
                        <td className="px-4 py-3" />
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                <strong className="text-foreground">Minimum shipping fee</strong> = the coupon works
                only when your parcel&apos;s shipping fee is at least this amount.
              </p>
              {check.packFootnotes.length > 0 ? (
                <ul className="mt-3 space-y-1 text-xs leading-relaxed text-muted">
                  {check.packFootnotes.map((note) => (
                    <li key={note.text}>
                      {note.lead ? <strong className="text-foreground">{note.lead} </strong> : null}
                      {note.text}
                    </li>
                  ))}
                </ul>
              ) : null}
              {qualifyBands.length > 0 ? (
                <>
                  <h3 className="mt-8 text-base font-black text-foreground">
                    Which fixed coupon your shipping fee qualifies for
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    A coupon qualifies when your shipping fee is at least its minimum. All fixed
                    coupons with a lower minimum qualify too.
                  </p>
                  <div className="mt-3 overflow-x-auto rounded-2xl border border-border">
                    <table className="w-full min-w-[480px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-surface/40">
                          <th className="px-4 py-3 font-bold text-foreground">Your shipping fee</th>
                          <th className="px-4 py-3 font-bold text-foreground">Highest fixed coupon you qualify for</th>
                          <th className="px-4 py-3 font-bold text-foreground">40% of this fee, before any cap (rounded to the cent)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qualifyBands.map((row) => (
                          <tr key={row.fee} className="border-b border-border/60 last:border-0">
                            <td className="px-4 py-3 text-foreground">{row.fee}</td>
                            <td className="px-4 py-3 text-muted">{row.highest}</td>
                            <td className="px-4 py-3 text-muted">{row.fortyPercent}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
              {check.qualifyNote ? (
                <p className="mt-3 text-sm leading-relaxed text-muted">{check.qualifyNote}</p>
              ) : null}
              {check.checked || check.notChecked ? (
                <div className="mt-6 rounded-2xl border border-accent/30 bg-accent/5 p-5 text-sm leading-relaxed text-muted">
                  <p className="font-black text-foreground">What we checked and what we didn&apos;t</p>
                  {check.checked ? (
                    <p className="mt-2">
                      <strong className="text-foreground">Checked ({verifiedDate}):</strong> {check.checked}
                    </p>
                  ) : null}
                  {check.notChecked ? (
                    <p className="mt-2">
                      <strong className="text-foreground">Not yet checked:</strong> {check.notChecked}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Comparison table */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              LitBuy coupon comparison
            </h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface/40">
                    <th className="px-4 py-3 font-bold text-foreground">Coupon</th>
                    <th className="px-4 py-3 font-bold text-foreground">Discount</th>
                    <th className="px-4 py-3 font-bold text-foreground">Status</th>
                    <th className="px-4 py-3 font-bold text-foreground">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {couponRows.map((row) => (
                    <tr key={row.coupon} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3 text-foreground">{row.coupon}</td>
                      <td className="px-4 py-3 text-muted">{row.discount}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-accent">
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">{row.updated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* How to claim */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              How to claim the coupon
            </h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-relaxed text-muted">
              <li>
                Click <strong className="text-foreground">Claim LitBuy Coupon</strong>{" "}
                on this page to open the official LitBuy registration screen.
              </li>
              <li>Create your free LitBuy account and complete signup.</li>
              <li>
                Browse finds on{" "}
                <Link href="/litbuy-finds" className="font-semibold text-accent hover:underline">
                  LitBuy Finds
                </Link>{" "}
                or search with{" "}
                <Link href="/ai" className="font-semibold text-accent hover:underline">
                  LitBuy AI
                </Link>
                .
              </li>
              <li>
                Add items to your cart and confirm the{" "}
                <strong className="text-foreground">40% shipping coupon</strong> and your
                other shipping coupons appear at checkout before you pay.
              </li>
            </ol>
          </section>

          {/* Redemption instructions */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Using a coupon at checkout
            </h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-relaxed text-muted">
              <li>
                Register a <strong className="text-foreground">new</strong> LitBuy account
                through the {LITBUY_INVITE_CODE} button on this page.
                {check.emailVerificationRequired ? " Verify your email." : ""}
              </li>
              {check.walletMenuPath ? (
                <li>
                  Open <strong className="text-foreground">{check.walletMenuPath}</strong> to
                  see your coupons, their minimum shipping fees and expiry dates.
                </li>
              ) : null}
              <li>
                Once your items reach the warehouse, create a parcel and go to the
                international shipping payment.
              </li>
              <li>
                {check.pack.some((row) => /\$\d/.test(row.minimum))
                  ? "Select a coupon whose minimum shipping fee your parcel meets."
                  : "Select a coupon in the coupon field."}
                {check.onePerParcel ? " Only one coupon applies per parcel." : ""}
              </li>
              <li>
                Check the discounted shipping total before you pay. If no coupon appears,
                see the next section.
              </li>
            </ol>
          </section>

          {/* Troubleshooting */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Why isn&apos;t my coupon showing?
            </h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 text-base leading-relaxed text-muted">
              {check.existingAccountRule ? (
                <li>
                  <strong className="text-foreground">The account already existed:</strong>{" "}
                  new-user coupons go to new accounts, and an invite code can&apos;t be added later.
                </li>
              ) : null}
              {check.minimumNote ? (
                <li>
                  <strong className="text-foreground">The parcel is below the coupon&apos;s minimum:</strong>{" "}
                  each coupon in the pack has its own minimum shipping fee. {check.minimumNote}
                </li>
              ) : null}
              <li>
                <strong className="text-foreground">The coupon has expired:</strong> check the
                expiry date in your coupon wallet.{check.expiryNote ? ` ${check.expiryNote}` : ""}
              </li>
              {check.shippingOnly ? (
                <li>
                  <strong className="text-foreground">Wrong payment step:</strong> coupons apply
                  to the international shipping payment, not the item payment.
                  {check.shippingOnlyNote ? ` ${check.shippingOnlyNote}` : ""}
                </li>
              ) : null}
              {check.onePerParcel ? (
                <li>
                  <strong className="text-foreground">Another coupon is already selected:</strong>{" "}
                  only one coupon applies per parcel.
                </li>
              ) : null}
              <li>
                <strong className="text-foreground">Still missing?</strong> Tell us in the{" "}
                <Link href="/litbuy-discord" className="font-semibold text-accent hover:underline">
                  LitBuy Discord
                </Link>
                , and we&apos;ll re-check the offer on a new account before changing this page.
              </li>
            </ul>
          </section>

          {/* Benefits */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">Coupon benefits</h2>
            <ul className="mt-4 space-y-2 text-base leading-relaxed text-muted">
              <li>
                <strong className="text-foreground">17 LitBuy shipping coupons</strong> in our new
                test account, including $409.89 in fixed-value coupons
              </li>
              <li>
                Up to <strong className="text-foreground">40% off international shipping</strong>{" "}
                when you register through this LitBuy coupon link
              </li>
              <li>Full warehouse QC photo access after you order</li>
              <li>Verified buy links from the LitBuy Finds catalog</li>
              <li>Order tracking and saved finds across devices</li>
            </ul>
          </section>

          {/* Coupon vs referral */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Coupon vs referral code
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              A <strong className="text-foreground">referral code</strong> (invite
              code) is entered or embedded when you register — it links your
              account to a referrer and can unlock welcome credits. A{" "}
              <strong className="text-foreground">coupon</strong> is typically
              applied at checkout for shipping or service fees. LitBuy often
              bundles registration benefits with referral links, so one verified
              signup URL covers both for new users.
            </p>
            <h3 className="mt-6 text-lg font-black text-foreground">
              Sign-up, invite, and influencer codes
            </h3>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Shoppers also look for a sign-up code, an invite code, a referral
              code, or an influencer code. Those names usually describe the same
              registration offer, not four separate discounts. LitBuy Finds does
              not have a different influencer code. The verified invite code is{" "}
              {LITBUY_INVITE_CODE}, and it is attached when you register at{" "}
              {LITBUY_COUPON_SIGNUP_URL}. For how that code is applied at signup,
              see the{" "}
              <Link
                href="/litbuy-invite-code"
                className="font-semibold text-accent hover:underline"
              >
                current LitBuy invite code
              </Link>
              .
            </p>
          </section>

          {/* Expiry */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Does the coupon expire?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              LitBuy promotions can change by season, region, and account type.
              We update the table above when we re-check the offer. If checkout
              does not show the expected discount, do not assume the code is
              still valid — check LitBuy&apos;s live promotions page instead.
            </p>
          </section>

          {/* Savings */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              How much can you save?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Product prices on LitBuy Finds are separate from coupons. For many
              hauls, international freight is a significant line item — the LitBuy
              shipping coupon (40% off in our test, no minimum) plus fixed-value
              shipping coupons from $1.76 to $106.02 can reduce your first haul cost.
              Which coupon saves more depends on your shipping fee. Savings vary by weight,
              destination, and shipping line. Confirm totals on LitBuy before paying.
            </p>
          </section>

          {/* Why LitBuy Finds */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              Why use LitBuy Finds coupons?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              LitBuy Finds pairs verified LitBuy coupon links with a searchable catalog
              of real products — spreadsheet finds, QC references, category
              browsing, and LitBuy AI. Claim the new-user shipping coupons once,
              then discover items worth buying without hunting expired
              LitBuy promo codes on random blogs.
            </p>
            <div className="mt-6 rounded-2xl border border-accent/25 bg-accent/5 p-5">
              <p className="text-sm font-bold text-foreground">
                Ready to claim your LitBuy coupon?
              </p>
              <p className="mt-1 text-sm text-muted">
                {LITBUY_COUPONS_PAGE_OFFER.headline} — free registration through our
                verified link.
              </p>
              <RegisterLink
                location="litbuy_coupons_footer"
                className="mt-4 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-bold text-background hover:opacity-90"
              >
                {LITBUY_COUPONS_PAGE_OFFER.ctaLabel}
              </RegisterLink>
            </div>
          </section>

          {/* After coupon — browse LitBuy Finds */}
          <section className="mt-12">
            <h2 className="text-xl font-black text-foreground">
              After you claim — browse LitBuy Finds
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Once your account is set up, use LitBuy Finds to shortlist products
              before you spend the coupon pack on shipping. Start with new drops,
              open the spreadsheet hub for organized browsing, check QC-linked
              listings, then pick an agent lane when you are ready to buy.
            </p>
            <ul className="mt-6 space-y-3">
              {LITBUY_COUPONS_DISCOVERY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-semibold text-accent hover:underline"
                  >
                    {link.label}
                  </Link>
                  <span className="text-sm text-muted"> — {link.description}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-6 flex flex-wrap gap-2">
              {LITBUY_COUPONS_INTERNAL_LINKS.map((link) => (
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
          </section>

          {/* FAQ */}
          <section className="mt-12 border-t border-border pt-10">
            <h2 className="text-xl font-black text-foreground">
              Frequently asked questions
            </h2>
            <dl className="mt-6 space-y-6">
              {faqs.map((faq) => (
                <div key={faq.question}>
                  <dt className="font-bold text-foreground">{faq.question}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </article>
    </>
  );
}
