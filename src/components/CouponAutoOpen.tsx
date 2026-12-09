"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useConversion } from "@/context/ConversionContext";
import { canAutoOpenCoupon, useCoupon } from "@/context/CouponContext";
import { LOCALE_PAGE_PATHS } from "@/lib/i18n/locales";

/** Pages where the offer is already the page itself. */
const SUPPRESSED_PATHS = new Set(["/litbuy-coupons", ...LOCALE_PAGE_PATHS]);

/** "Started browsing finds": scrolled this many screens… */
const BROWSE_SCROLL_SCREENS = 0.8;
/** …after at least this long on the site, */
const BROWSE_MIN_DWELL_MS = 6_000;
/** …or opened this many products. */
const BROWSE_PRODUCT_VIEWS = 2;
/** Exit intent is ignored in the first moments after landing. */
const EXIT_MIN_DWELL_MS = 3_000;
const OPEN_DELAY_MS = 400;

/** Another dialog (product preview, menu) is open: never stack on top of it. */
function otherDialogOpen() {
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}

/**
 * Opens the 40% shipping coupon popup automatically, once per session:
 * - exit intent (desktop): pointer leaves through the top of the window
 * - browsing: the visitor has started browsing finds (scroll + dwell, or product views)
 * Frequency rules (session, 3-day "maybe later", 30-day after claim) live in CouponContext.
 */
export default function CouponAutoOpen() {
  const pathname = usePathname();
  const { autoOpenCoupon } = useCoupon();
  const { uniqueProductViews } = useConversion();
  const startedAt = useRef(0);
  const done = useRef(false);

  const suppressed = SUPPRESSED_PATHS.has(pathname ?? "");

  useEffect(() => {
    if (!startedAt.current) startedAt.current = Date.now();
  }, []);

  // Browsing by product views.
  useEffect(() => {
    if (suppressed || done.current || uniqueProductViews < BROWSE_PRODUCT_VIEWS) return;
    const timer = window.setTimeout(() => {
      if (done.current || otherDialogOpen()) return;
      done.current = autoOpenCoupon("browsing");
    }, OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [suppressed, uniqueProductViews, autoOpenCoupon]);

  // Browsing by scroll + exit intent.
  useEffect(() => {
    if (suppressed || done.current || !canAutoOpenCoupon()) return;

    let timer = 0;
    const fire = (trigger: "browsing" | "exit_intent") => {
      if (done.current || timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        if (done.current || otherDialogOpen()) return;
        done.current = autoOpenCoupon(trigger);
      }, trigger === "exit_intent" ? 0 : OPEN_DELAY_MS);
    };

    const onScroll = () => {
      const dwell = Date.now() - startedAt.current;
      if (dwell < BROWSE_MIN_DWELL_MS) return;
      if (window.scrollY >= window.innerHeight * BROWSE_SCROLL_SCREENS) fire("browsing");
    };

    const onMouseOut = (event: MouseEvent) => {
      if (event.relatedTarget || event.clientY > 0) return;
      if (Date.now() - startedAt.current < EXIT_MIN_DWELL_MS) return;
      fire("exit_intent");
    };

    // A visitor who scrolled quickly before the dwell time is reached still counts.
    const dwellTimer = window.setTimeout(onScroll, BROWSE_MIN_DWELL_MS);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseOut);
    window.addEventListener("mouseout", onMouseOut);
    return () => {
      window.clearTimeout(dwellTimer);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("mouseleave", onMouseOut);
      window.removeEventListener("mouseout", onMouseOut);
    };
  }, [suppressed, pathname, autoOpenCoupon]);

  return null;
}
