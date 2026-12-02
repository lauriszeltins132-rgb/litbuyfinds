"use client";

import { useEffect, type ComponentProps } from "react";
import { LITBUY_SIGNUP_URL } from "@/lib/constants";
import { trackRegisterClick, trackRegisterImpression } from "@/lib/analytics-events";
import { trackCouponFunnel, type CouponFunnelEvent } from "@/lib/coupon-funnel";

type RegisterLinkProps = Omit<ComponentProps<"a">, "href"> & {
  location: string;
  /** Optional coupon-funnel event fired on click (only /litbuy-coupons sets it). */
  funnelEvent?: CouponFunnelEvent;
  /** Location reported with funnelEvent (defaults to `location`). */
  funnelLocation?: string;
};

export default function RegisterLink({
  location,
  funnelEvent,
  funnelLocation,
  onClick,
  children,
  ...props
}: RegisterLinkProps) {
  useEffect(() => {
    trackRegisterImpression(location);
  }, [location]);

  return (
    <a
      href={LITBUY_SIGNUP_URL}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={(event) => {
        trackRegisterClick(location);
        if (funnelEvent) {
          trackCouponFunnel(funnelEvent, funnelLocation ?? location, event.currentTarget.href);
        }
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
