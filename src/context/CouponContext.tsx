"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export type CouponOpenSource = "manual" | "exit_intent" | "browsing";

type CouponContextValue = {
  isOpen: boolean;
  source: CouponOpenSource;
  /** Visitor asked for it (button, link): always opens. */
  openCoupon: (source?: unknown) => void;
  /** Automatic trigger: opens only if the frequency rules allow it. Returns true if it opened. */
  autoOpenCoupon: (source: Exclude<CouponOpenSource, "manual">) => boolean;
  /** "Maybe later" / close / backdrop. */
  closeCoupon: () => void;
  /** Visitor clicked the claim button. */
  markClaimed: () => void;
};

const CouponContext = createContext<CouponContextValue | null>(null);

const DISMISS_KEY = "litbuy-finds-offer-dismissed";
const CLAIMED_KEY = "litbuy-finds-offer-claimed";
const SESSION_SHOWN_KEY = "litbuy-finds-offer-shown";
const DAY_MS = 24 * 60 * 60 * 1000;
/** After "Maybe later", don't auto-open again for 3 days. */
const DISMISS_COOLDOWN_MS = 3 * DAY_MS;
/** After a claim click, don't auto-open again for 30 days. */
const CLAIMED_COOLDOWN_MS = 30 * DAY_MS;

function within(key: string, ms: number): boolean {
  try {
    const at = Number(localStorage.getItem(key));
    return Number.isFinite(at) && at > 0 && Date.now() - at < ms;
  } catch {
    return false;
  }
}

function stamp(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // storage unavailable: popup simply behaves per page load
  }
}

/** Automatic opens are allowed once per session, outside the cooldowns. */
export function canAutoOpenCoupon(): boolean {
  try {
    if (sessionStorage.getItem(SESSION_SHOWN_KEY)) return false;
  } catch {
    return false;
  }
  return !within(DISMISS_KEY, DISMISS_COOLDOWN_MS) && !within(CLAIMED_KEY, CLAIMED_COOLDOWN_MS);
}

export function CouponProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [source, setSource] = useState<CouponOpenSource>("manual");

  const openCoupon = useCallback(() => {
    setSource("manual");
    setIsOpen(true);
  }, []);

  const autoOpenCoupon = useCallback(
    (trigger: Exclude<CouponOpenSource, "manual">) => {
      if (isOpen || !canAutoOpenCoupon()) return false;
      try {
        sessionStorage.setItem(SESSION_SHOWN_KEY, trigger);
      } catch {
        return false;
      }
      setSource(trigger);
      setIsOpen(true);
      return true;
    },
    [isOpen]
  );

  const closeCoupon = useCallback(() => {
    setIsOpen(false);
    stamp(DISMISS_KEY);
  }, []);

  const markClaimed = useCallback(() => {
    setIsOpen(false);
    stamp(CLAIMED_KEY);
  }, []);

  const value = useMemo(
    () => ({ isOpen, source, openCoupon, autoOpenCoupon, closeCoupon, markClaimed }),
    [isOpen, source, openCoupon, autoOpenCoupon, closeCoupon, markClaimed]
  );

  return (
    <CouponContext.Provider value={value}>{children}</CouponContext.Provider>
  );
}

export function useCoupon() {
  const context = useContext(CouponContext);
  if (!context) {
    throw new Error("useCoupon must be used within CouponProvider");
  }
  return context;
}
