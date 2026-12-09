"use client";

import { useEffect, useRef } from "react";
import { useCoupon } from "@/context/CouponContext";
import { LITBUY_INVITE_CODE } from "@/lib/constants";
import { LITBUY_COUPONS_OFFER } from "@/lib/litbuy-coupons-page";
import { trackPopupClose, trackPopupImpression } from "@/lib/analytics-events";
import RegisterLink from "./RegisterLink";

const POPUP_LOCATION = "coupon_popup";

/** "40% OFF" → "40". Keeps the popup in sync with the coupon page. */
const SHIPPING_PERCENT = LITBUY_COUPONS_OFFER.shippingDiscount.replace(/[^\d]/g, "");
const COUPON_COUNT = LITBUY_COUPONS_OFFER.newUserCouponCount;

export default function CouponModal() {
  const { isOpen, source, closeCoupon, markClaimed } = useCoupon();
  const ctaRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    trackPopupImpression(POPUP_LOCATION, source);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    ctaRef.current?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        trackPopupClose(POPUP_LOCATION, source);
        closeCoupon();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [isOpen, source, closeCoupon]);

  if (!isOpen) return null;

  const dismiss = () => {
    trackPopupClose(POPUP_LOCATION, source);
    closeCoupon();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close coupon offer"
        tabIndex={-1}
        className="coupon-backdrop absolute inset-0 bg-[#0c0d09]/70 backdrop-blur-[3px]"
        onClick={dismiss}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coupon-popup-title"
        aria-describedby="coupon-popup-desc"
        className="coupon-ticket coupon-pop relative w-full max-w-[400px] bg-white text-[#1A1916] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]"
      >
        {/* Ticket stub */}
        <div className="coupon-ticket__stub relative h-[200px] overflow-hidden bg-[#13150f] px-6 pt-5 text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(143,204,31,0.35),transparent_65%)]"
          />
          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-[#8FCC1F]/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#B5E853]">
              New-user offer
            </span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close"
              className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B5E853]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="relative mt-3 flex items-end gap-3">
            <span className="text-[92px] font-black leading-[0.8] tracking-[-0.06em] text-[#9FD82B]">
              {SHIPPING_PERCENT}
              <span className="text-[56px] tracking-[-0.04em]">%</span>
            </span>
            <span className="mb-1 text-[15px] font-extrabold uppercase leading-[1.1] tracking-[0.04em]">
              Off
              <br />
              shipping
            </span>
          </div>
          <p className="relative mt-3 text-xs font-medium text-white/55">
            International shipping · eligible new LitBuy accounts
          </p>
        </div>

        {/* Perforation */}
        <div aria-hidden className="coupon-ticket__tear relative h-0">
          <div className="absolute inset-x-6 top-0 border-t-2 border-dashed border-[#13150f]/15" />
        </div>

        {/* Receipt */}
        <div className="px-6 pb-6 pt-6">
          <h2 id="coupon-popup-title" className="text-[22px] font-black leading-tight tracking-[-0.01em]">
            Claim your {SHIPPING_PERCENT}% shipping coupon
          </h2>
          <p id="coupon-popup-desc" className="mt-1.5 text-sm leading-relaxed text-[#65635C]">
            Sign up free on LitBuy through our link and the new-user offer unlocks on your account.
          </p>

          <dl className="mt-5 divide-y divide-[#1A1916]/[0.07] rounded-2xl bg-[#F2F1ED] px-4 text-sm">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#65635C]">International shipping</dt>
              <dd className="font-extrabold">up to {SHIPPING_PERCENT}% off</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#65635C]">New-user coupons</dt>
              <dd className="font-extrabold">{COUPON_COUNT} (incl. the {SHIPPING_PERCENT}% coupon)</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#65635C]">Invite code</dt>
              <dd className="flex items-center gap-2">
                <span className="rounded-md border border-dashed border-[#1A1916]/25 bg-white px-2 py-0.5 font-mono text-[13px] font-bold tracking-[0.12em]">
                  {LITBUY_INVITE_CODE}
                </span>
                <span className="text-xs text-[#65635C]">auto-applied</span>
              </dd>
            </div>
          </dl>

          <RegisterLink
            ref={ctaRef}
            location={`${POPUP_LOCATION}_${source}`}
            onClick={markClaimed}
            className="group mt-5 flex h-14 w-full items-center justify-between rounded-2xl bg-[#13150f] pl-6 pr-2 text-[15px] font-black text-white transition hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CB518] active:scale-[0.99]"
          >
            Claim my {SHIPPING_PERCENT}% coupon
            <span
              aria-hidden
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9FD82B] text-[#13150f] transition group-hover:translate-x-0.5"
            >
              <svg width="16" height="16" viewBox="0 0 16 16">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </RegisterLink>

          <button
            type="button"
            onClick={dismiss}
            className="mx-auto mt-3 block rounded-lg px-3 py-1.5 text-sm font-semibold text-[#65635C] transition hover:text-[#1A1916]"
          >
            Maybe later
          </button>

          <p className="mt-2 text-center text-[11px] leading-snug text-[#65635C]/80">
            For eligible new accounts. Your final shipping total is shown at LitBuy checkout.
          </p>
        </div>
      </div>
    </div>
  );
}
