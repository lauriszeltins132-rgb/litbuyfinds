"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
const MORE_COUPONS =
  FIXED && LITBUY_OFFER_CHECK.walletCount
    ? `+ ${LITBUY_OFFER_CHECK.walletCount - 1} more shipping coupons, including ${FIXED.qty} fixed-value coupons worth ${FIXED.total} in total`
    : null;

/** Bottom dock plus the LitBuy AI button. A claim control in this band is covered. */
const MOBILE_OBSTRUCTION_PX = 176;

function claimButtonIsUsable(node: HTMLElement, viewportHeight: number) {
  const rect = node.getBoundingClientRect();
  if (rect.height <= 0) return false;
  const limit = viewportHeight - MOBILE_OBSTRUCTION_PX;
  return rect.top >= 0 && rect.bottom <= limit;
}

export default function CouponPageOffer() {
  const claimRef = useRef<HTMLAnchorElement>(null);
  const [sticky, setSticky] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    trackCouponPageView();
  }, []);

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
            className="fixed z-[70] flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-panel/95 px-3 py-2 shadow-[0_8px_24px_rgba(26,25,22,0.12)] sm:hidden"
            style={{
              left: "max(0.75rem, env(safe-area-inset-left, 0px))",
              right: "max(0.75rem, env(safe-area-inset-right, 0px))",
              bottom: "calc(4.6rem + env(safe-area-inset-bottom, 0px))",
            }}
          >
            <p className="text-xs font-black uppercase leading-tight tracking-tight text-foreground">
              {SHIPPING_PERCENT} off shipping
            </p>
            <RegisterLink
              location="litbuy_coupons_sticky"
              onClick={(event) =>
                trackCouponFunnel("coupon_sticky_signup_click", "coupon_sticky", event.currentTarget.href)
              }
              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-accent px-3.5 py-2 text-[11px] font-black text-background"
            >
              {CLAIM_LABEL}
            </RegisterLink>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="mt-3 rounded-2xl border border-accent/30 bg-panel px-3.5 py-2.5 shadow-[0_8px_24px_rgba(26,25,22,0.05)] sm:mt-5 sm:px-5 sm:py-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
          New-user offer with code {LITBUY_INVITE_CODE}
        </p>
        <p className="mt-0.5 text-[1.28rem] font-black uppercase leading-none tracking-tight text-foreground sm:mt-1 sm:text-3xl sm:leading-none">
          {SHIPPING_PERCENT} off shipping
        </p>
        <p className="mt-1 text-[13px] font-semibold leading-snug text-foreground sm:mt-2 sm:text-sm">
          No minimum shipping fee · valid 30 days
        </p>
        {MORE_COUPONS ? (
          <p className="mt-0.5 text-[13px] leading-snug text-muted sm:text-sm">{MORE_COUPONS}</p>
        ) : null}
        <p className="mt-1.5 text-sm font-bold text-foreground sm:mt-3">
          Invite code{" "}
          <span className="rounded-md bg-accent/15 px-2 py-0.5 font-black tracking-wide text-accent">
            {LITBUY_INVITE_CODE}
          </span>
        </p>
        <RegisterLink
          ref={claimRef}
          location="litbuy_coupons_offer"
          onClick={(event) =>
            trackCouponFunnel("coupon_hero_signup_click", "coupon_hero", event.currentTarget.href)
          }
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-accent px-4 text-sm font-black text-background transition hover:bg-accent-hover sm:mt-3 sm:min-h-12"
        >
          {CLAIM_LABEL}
        </RegisterLink>
        <p className="mt-1.5 text-center text-[11px] text-muted sm:mt-2 sm:text-xs">
          Opens LitBuy sign-up with code {LITBUY_INVITE_CODE}. Our test account got its
          coupons on registration day.
        </p>
      </div>
      {stickyBar}
    </>
  );
}
