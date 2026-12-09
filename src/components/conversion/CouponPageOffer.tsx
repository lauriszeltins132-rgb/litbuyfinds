"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import RegisterLink from "@/components/RegisterLink";
import { trackCouponFunnel, trackCouponPageView } from "@/lib/coupon-funnel";
import {
  LITBUY_COUPONS_OFFER,
  LITBUY_INVITE_CODE,
  LITBUY_OFFER_CHECK,
  getLitbuyFixedCouponTotal,
} from "@/lib/litbuy-coupons-page";

const SHIPPING_PERCENT = LITBUY_COUPONS_OFFER.shippingDiscount.replace(/\s*OFF$/i, "");
const CLAIM_LABEL = `Claim Your ${SHIPPING_PERCENT} Coupon`;
/** Page-local card copy (file 23 §2), only from the recorded check. */
const FIXED = getLitbuyFixedCouponTotal();
const COUNT = LITBUY_OFFER_CHECK.walletCount;

/** Card text and analytics locations; locale pages pass their own (e.g. /de/litbuy-gutscheine). */
export type CouponOfferCopy = {
  /** Set on the sticky bar, which is portaled outside the page's own lang wrapper. */
  lang?: string;
  eyebrow: ReactNode;
  big: ReactNode;
  bigSuffix: ReactNode;
  packLine: ReactNode | null;
  chips: string[];
  chipsLabel: string;
  inviteLabel: ReactNode;
  copy: string;
  copied: string;
  copiedAnnouncement: string;
  claim: ReactNode;
  stickyText: ReactNode;
  stickyClaim: ReactNode;
  underCta: ReactNode;
  other: ReactNode | null;
  locations: { offer: string; sticky: string; heroFunnel: string; stickyFunnel: string; copy: string; pageView: string };
};

/** /litbuy-coupons. Kept as the exact JSX the card rendered before the copy prop existed. */
const enCopy = (): CouponOfferCopy => ({
  eyebrow: <>New-user offer with code {LITBUY_INVITE_CODE}</>,
  big: <>{SHIPPING_PERCENT} OFF</>,
  bigSuffix: "shipping",
  packLine: COUNT ? <>1 of {COUNT} shipping coupons in your new-account pack</> : null,
  chips: ["No minimum", "Valid 30 days", "New accounts"],
  chipsLabel: "Coupon conditions",
  inviteLabel: "Invite code",
  copy: "Copy",
  copied: "Copied ✓",
  copiedAnnouncement: `Code ${LITBUY_INVITE_CODE} copied`,
  claim: CLAIM_LABEL,
  stickyText: <>{SHIPPING_PERCENT} off shipping</>,
  stickyClaim: CLAIM_LABEL,
  underCta: (
    <>
      <strong className="text-foreground">Code {LITBUY_INVITE_CODE} is filled in automatically</strong>{" "}
      when you sign up through our button.
    </>
  ),
  other:
    FIXED && COUNT ? (
      <>
        <strong className="text-foreground">The other {COUNT - 1}:</strong> {FIXED.qty}{" "}
        fixed-value coupons worth <strong className="tabular-nums text-foreground">{FIXED.total}</strong>{" "}
        (each unlocks at a minimum shipping fee, e.g. $4.24 off from $35.17, $42.40 off from
        $353.23) + 1 more.{" "}
        <a href="#coupon-pack" className="font-semibold text-accent hover:underline">
          See all minimums →
        </a>
      </>
    ) : null,
  locations: {
    offer: "litbuy_coupons_offer",
    sticky: "litbuy_coupons_sticky",
    heroFunnel: "coupon_hero",
    stickyFunnel: "coupon_sticky",
    copy: "coupon_hero_code",
    pageView: "litbuy_coupons",
  },
});

/** Bottom dock only: the LitBuy AI button is hidden while the hero claim button is on screen. */
const MOBILE_OBSTRUCTION_PX = 96;

function claimButtonIsUsable(node: HTMLElement, viewportHeight: number) {
  const rect = node.getBoundingClientRect();
  if (rect.height <= 0) return false;
  const limit = viewportHeight - MOBILE_OBSTRUCTION_PX;
  return rect.top >= 0 && rect.bottom <= limit;
}

export default function CouponPageOffer({ copy = enCopy() }: { copy?: CouponOfferCopy }) {
  const claimRef = useRef<HTMLAnchorElement>(null);
  const [sticky, setSticky] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(LITBUY_INVITE_CODE);
      setCopied(true);
      trackCouponFunnel("coupon_code_copy", copy.locations.copy);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the code stays visible to copy by hand.
    }
  };

  useEffect(() => {
    trackCouponPageView(copy.locations.pageView);
  }, [copy.locations.pageView]);

  useLayoutEffect(() => {
    const node = claimRef.current;
    const mobile = window.matchMedia("(max-width: 639px)");

    const syncClaimChrome = (claimOnScreen: boolean) => {
      const hideAi = claimOnScreen && mobile.matches;
      const hidden = document.body.hasAttribute("data-coupon-claim-visible");
      if (hideAi && !hidden) document.body.setAttribute("data-coupon-claim-visible", "");
      else if (!hideAi && hidden) document.body.removeAttribute("data-coupon-claim-visible");
    };

    const claimOnScreen = () => {
      if (!node) return false;
      const rect = node.getBoundingClientRect();
      return rect.height > 0 && rect.bottom > 12 && rect.top < window.innerHeight - 12;
    };

    const sync = () => {
      const onScreen = mobile.matches && claimOnScreen();
      syncClaimChrome(onScreen);
      if (!mobile.matches || !node) {
        setSticky(false);
        return;
      }
      setSticky(!claimButtonIsUsable(node, window.innerHeight));
    };

    setMounted(true);
    sync();

    const observer = new IntersectionObserver(() => sync(), {
      threshold: [0, 0.5, 1],
    });
    if (node) observer.observe(node);

    mobile.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync);
      document.body.removeAttribute("data-coupon-claim-visible");
    };
  }, []);

  const stickyBar =
    sticky && mounted
      ? createPortal(
          <div
            data-coupon-sticky=""
            lang={copy.lang}
            className="fixed z-[70] flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-panel/95 px-3 py-2 shadow-[0_8px_24px_rgba(26,25,22,0.12)] sm:hidden"
            style={{
              left: "max(0.75rem, env(safe-area-inset-left, 0px))",
              right: "max(0.75rem, env(safe-area-inset-right, 0px))",
              bottom: "calc(4.6rem + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <p className="text-xs font-black uppercase leading-tight tracking-tight text-foreground">
              {copy.stickyText}
            </p>
            <RegisterLink
              location={copy.locations.sticky}
              onClick={(event) =>
                trackCouponFunnel("coupon_sticky_signup_click", copy.locations.stickyFunnel, event.currentTarget.href)
              }
              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap min-h-11 rounded-full bg-accent px-3.5 py-2 text-[11px] font-black text-background"
            >
              {copy.stickyClaim}
            </RegisterLink>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="relative mt-3 overflow-hidden rounded-2xl border border-accent/40 bg-panel shadow-[0_12px_32px_rgba(26,25,22,0.08)] sm:mt-5">
        <div className="px-4 pb-3 pt-3 sm:px-6 sm:pt-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
            {copy.eyebrow}
          </p>
          <p className="mt-1 flex items-baseline gap-2 leading-none">
            <span className="text-[2.6rem] font-black tracking-tight text-accent tabular-nums sm:text-6xl">
              {copy.big}
            </span>
            <span className="text-lg font-black uppercase text-foreground sm:text-2xl">{copy.bigSuffix}</span>
          </p>
          {copy.packLine ? (
            <p className="mt-1 text-[13px] font-semibold text-foreground sm:text-sm">
              {copy.packLine}
            </p>
          ) : null}
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={copy.chipsLabel}>
            {copy.chips.map((chip) => (
              <li
                key={chip}
                className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold text-foreground"
              >
                {chip}
              </li>
            ))}
          </ul>
        </div>
        {/* perforated ticket edge */}
        <div className="relative border-t-2 border-dashed border-accent/30" aria-hidden>
          <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border border-accent/40 bg-background" />
          <span className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-accent/40 bg-background" />
        </div>
        <div className="px-4 pb-4 pt-3 sm:px-6 sm:pb-5">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 px-3 py-1.5">
            <p className="text-sm text-muted">
              {copy.inviteLabel}{" "}
              <span className="font-mono text-base font-black tracking-widest text-foreground">
                {LITBUY_INVITE_CODE}
              </span>
            </p>
            <button
              type="button"
              onClick={copyCode}
              className="min-h-9 rounded-full border border-accent/40 px-3 text-xs font-black text-accent transition hover:bg-accent/10"
            >
              {copied ? copy.copied : copy.copy}
            </button>
            <span className="sr-only" aria-live="polite">
              {copied ? copy.copiedAnnouncement : ""}
            </span>
          </div>
          <RegisterLink
            ref={claimRef}
            location={copy.locations.offer}
            onClick={(event) =>
              trackCouponFunnel("coupon_hero_signup_click", copy.locations.heroFunnel, event.currentTarget.href)
            }
            className="mt-2.5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-4 text-base font-black text-background transition hover:bg-accent-hover"
          >
            {copy.claim}
          </RegisterLink>
          <p className="mt-1.5 text-center text-[11px] text-muted sm:text-xs">{copy.underCta}</p>
          {copy.other ? (
            <p className="mt-3 border-t border-border pt-3 text-[13px] leading-snug text-muted sm:text-sm">
              {copy.other}
            </p>
          ) : null}
        </div>
      </div>
      {stickyBar}
    </>
  );
}
