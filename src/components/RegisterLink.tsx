"use client";

import { useCallback, useEffect, useState, type ComponentProps, type Ref } from "react";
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
  ref,
  ...props
}: RegisterLinkProps) {
  const [node, setNode] = useState<HTMLAnchorElement | null>(null);
  const attachRef = useCallback(
    (element: HTMLAnchorElement | null) => {
      setNode(element);
      setRef(ref, element);
    },
    [ref]
  );

  // An impression is the link being at least half on screen, not merely mounted.
  useEffect(() => {
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      trackRegisterImpression(location);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackRegisterImpression(location);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, location]);

  return (
    <a
      ref={attachRef}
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

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}
