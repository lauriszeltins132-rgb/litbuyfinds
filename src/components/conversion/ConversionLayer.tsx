"use client";

import ProductBrowseSignupNudge from "./ProductBrowseSignupNudge";
import UnlockVerifiedLinksPrompt from "./UnlockVerifiedLinksPrompt";

/**
 * Global conversion nudges — contextual, dismissible, non-blocking.
 * The exit-intent and browsing popups are handled by CouponAutoOpen + CouponModal
 * (one 40% shipping coupon popup, at most once per session).
 */
export default function ConversionLayer() {
  return (
    <>
      <UnlockVerifiedLinksPrompt />
      <ProductBrowseSignupNudge />
    </>
  );
}
