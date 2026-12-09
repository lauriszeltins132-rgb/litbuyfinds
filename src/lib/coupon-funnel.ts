import { trackConversion } from "./analytics-events";
import { isMobileViewport } from "./is-mobile-viewport";

/**
 * /litbuy-coupons funnel events. Tracking only: nothing here renders or changes the page.
 * Every event goes through the existing trackConversion pipeline (Vercel Analytics custom
 * event + /api/analytics/event) with the same core properties.
 */
export type CouponFunnelEvent =
  | "coupon_page_view"
  | "coupon_hero_signup_click"
  | "coupon_sticky_signup_click"
  | "coupon_mid_signup_click"
  | "coupon_proof_signup_click"
  /** Copy button on the invite code: an intent signal, not a click on the registration link. */
  | "coupon_code_copy";

const SESSION_KEY = "lbf-coupon-session";

/** Anonymous per-tab session id (sessionStorage, cleared when the tab closes). */
function getSessionId(): string | undefined {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

/**
 * @param location  which control fired (coupon_hero, coupon_hero_button, coupon_mid, coupon_proof, coupon_sticky)
 * @param destination  the outbound URL the click opens (the link's own href)
 */
export function trackCouponFunnel(
  event: CouponFunnelEvent,
  location: string,
  destination?: string
) {
  if (typeof window === "undefined") return;
  trackConversion(event, {
    location,
    href: window.location.pathname,
    variant: isMobileViewport() ? "mobile" : "desktop",
    destination,
    sessionId: getSessionId(),
    // Clicks on the LitBuy register link only; completed registrations happen on litbuy.com.
    stage: event.endsWith("_signup_click") ? "registration_link_click" : undefined,
  });
}

/**
 * Page view, at most once per page visit: re-renders never re-fire (callers use an effect
 * with no dependencies) and a remount within 1s (React strict/dev double-mount, fast
 * re-attach) is ignored. Navigating away and back counts as a new view.
 */
let lastPageViewAt = 0;
export function trackCouponPageView(location = "litbuy_coupons") {
  const now = Date.now();
  if (now - lastPageViewAt < 1000) return;
  lastPageViewAt = now;
  trackCouponFunnel("coupon_page_view", location);
}
