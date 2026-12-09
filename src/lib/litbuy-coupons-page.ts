import { LITBUY_INVITE_CODE, LITBUY_SIGNUP_URL } from "./constants";
import { formatContentDate } from "./content-dates";

export const LITBUY_COUPONS_PATH = "/litbuy-coupons";
export const LITBUY_COUPON_SIGNUP_URL = LITBUY_SIGNUP_URL;
export { LITBUY_INVITE_CODE };

/** LitBuy coupon URL variants — thin aliases still 301 to /litbuy-coupons */
export const LITBUY_COUPON_REDIRECT_SLUGS = [
  "litbuy-coupon",
  "litbuy-promo-code",
  "litbuy-referral-code",
  "litbuy-referral-bonus",
  "litbuy-discount",
  "litbuy-promo",
  "best-litbuy-coupon",
] as const;

/** Primary registration offer shown on the canonical LitBuy coupon page */
export const LITBUY_COUPONS_OFFER = {
  /** LitBuy's official new-user offer (2026-12-09): 17 shipping coupons, the 40% coupon is one of them. */
  newUserCouponCount: "17",
  newUserCouponLabel: "New-user shipping coupons",
  shippingDiscount: "40% OFF",
  shippingDiscountLabel: "International shipping",
  headline: "17 Shipping Coupons (incl. 40% Off Shipping)",
  subline:
    "Register through our verified LitBuy coupon link to unlock the new-user welcome pack and shipping discount.",
  disclaimer:
    "Offers apply to eligible new LitBuy accounts. Confirm the live coupon total on LitBuy checkout before paying.",
} as const;

export type LitbuyCouponStatus = "Verified" | "Check at checkout" | "Not seen in our check";

/** What one row looked like on the check; null = not checked (renders "Check at checkout"). */
type RowCheck = "Verified" | "Not seen in our check" | null;

export type LitbuyOfferCheck = {
  /** YYYY-MM-DD of the check. */
  verifiedIso: string | null;
  country: string | null;
  /** Wallet currency shown in the check; used when no country was recorded. */
  currency: string | null;
  /** Owner confirmed the account was new on that date and registered with invite code SMKS. */
  accountConfirmedNewWithSmks: boolean;
  /** inviteCode follows accountConfirmedNewWithSmks. */
  /** welcomePack becomes "Verified" only when a check captures every coupon in the pack. */
  rows: { welcomePack: RowCheck; shippingDiscount: RowCheck; freeAccount: RowCheck };
  packIntro: string | null;
  /** Coupon count on the wallet tab ("Shipping Coupon(17)"), confirmed by the owner. */
  walletCount: number | null;
  /**
   * Numeric source of truth for the fixed coupons seen: Table A's total and Table B come from it.
   * validUntil: the expiry dates visible in the screenshots (YYYY-MM-DD), empty when cut off.
   */
  fixedCoupons: ReadonlyArray<{ value: number; minimum: number; qty: number; validUntil: readonly string[] }>;
  /** The percentage shipping coupon, numerically (locale pages format it themselves). */
  percentCoupon: { percent: number; minimum: number; validUntil: string; validDays: number } | null;
  /** Table A rows, copied exactly from the record. */
  pack: ReadonlyArray<{ coupon: string; qty: string; minimum: string; validity: string; dateVisible: string }>;
  packFootnotes: ReadonlyArray<{ lead?: string; text: string }>;
  qualifyNote: string | null;
  /** Table C trust box. */
  checked: string | null;
  notChecked: string | null;
  /** true only if the check showed shipping coupons only. */
  shippingOnly: boolean | null;
  shippingOnlyNote: string | null;
  minimumNote: string | null;
  expiryNote: string | null;
  emailVerificationRequired: boolean | null;
  walletMenuPath: string | null;
  onePerParcel: boolean | null;
  /** Exact rule seen for adding an invite code to an existing account. */
  existingAccountRule: string | null;
  /** Exact rule seen for using more than one coupon on a parcel. */
  multipleCouponsRule: string | null;
  /** Appended to the existing "Do LitBuy coupons expire?" answer. */
  validityNote: string | null;
  walletImages: ReadonlyArray<{ src: string; width: number; height: number; alt: string }>;
  galleryCaption: string | null;
};

/**
 * Set by hand from ~/gsc-reports/litbuyfinds/2026-12-09/22-litbuy-offer-verification-record.md
 * (Check 1) with copy from spec 21 §11. Never derived from catalog sync or build time.
 * Every null hides the text that depends on it. Stale after 2026-12-31: re-check on a new account.
 */
export const LITBUY_OFFER_CHECK: LitbuyOfferCheck = {
  verifiedIso: "2026-12-09",
  country: null,
  currency: "USD",
  accountConfirmedNewWithSmks: true, // owner confirmation 2026-12-09 (file 23 §0 C1)
  rows: { welcomePack: null, shippingDiscount: "Verified", freeAccount: null },
  packIntro:
    "This is what the LitBuy coupon wallet showed on December 9, 2026: 17 shipping coupons and 0 product coupons. The coupons cut the international shipping fee, not item prices. Each fixed coupon needs a minimum shipping fee. Below are the 16 coupons individually visible in our screenshots, plus one more that isn't.",
  walletCount: 17,
  fixedCoupons: [
    { value: 106.02, minimum: 883.33, qty: 2, validUntil: ["2026-12-31"] },
    { value: 42.4, minimum: 353.23, qty: 2, validUntil: ["2026-12-31"] },
    { value: 21.2, minimum: 176.53, qty: 2, validUntil: ["2026-12-31"] },
    { value: 16.96, minimum: 141.19, qty: 2, validUntil: ["2026-12-31"] },
    { value: 10.6, minimum: 88.18, qty: 2, validUntil: ["2026-12-31"] },
    { value: 4.24, minimum: 35.17, qty: 2, validUntil: ["2026-12-31"] },
    { value: 3.53, minimum: 0, qty: 1, validUntil: [] },
    { value: 1.76, minimum: 0, qty: 2, validUntil: ["2026-12-31", "2027-12-31"] },
  ],
  percentCoupon: { percent: 40, minimum: 0, validUntil: "2027-01-08", validDays: 30 },
  pack: [
    { coupon: "40% off shipping", qty: "1", minimum: "$0", validity: "Jan 8, 2027 (30 days after issue)", dateVisible: "1 of 1" },
    { coupon: "$106.02 off", qty: "2", minimum: "$883.33", validity: "Dec 31, 2026", dateVisible: "1 of 2 (other cut off)" },
    { coupon: "$42.40 off", qty: "2", minimum: "$353.23", validity: "Dec 31, 2026", dateVisible: "2 of 2" },
    { coupon: "$21.20 off", qty: "2", minimum: "$176.53", validity: "Dec 31, 2026", dateVisible: "1 of 2 (other cut off)" },
    { coupon: "$16.96 off", qty: "2", minimum: "$141.19", validity: "Dec 31, 2026", dateVisible: "2 of 2" },
    { coupon: "$10.60 off", qty: "2", minimum: "$88.18", validity: "Dec 31, 2026", dateVisible: "1 of 2 (other cut off)" },
    { coupon: "$4.24 off", qty: "2", minimum: "$35.17", validity: "Dec 31, 2026", dateVisible: "2 of 2" },
    { coupon: "$3.53 off", qty: "1", minimum: "$0", validity: "not visible", dateVisible: "0 of 1 (cut off)" },
    { coupon: "$1.76 off", qty: "2", minimum: "$0", validity: "Dec 31, 2026 and Dec 31, 2027", dateVisible: "2 of 2" },
    { coupon: "1 more coupon (not individually visible in our screenshots)", qty: "1", minimum: "—", validity: "—", dateVisible: "—" },
  ],
  packFootnotes: [
    {
      text: "LitBuy's official new-user offer lists 17 shipping coupons, including 40% off shipping; it doesn't state a total value. The 15 fixed coupons visible in our screenshots total $409.89.",
    },
    {
      text: "Dates are from the wallet we checked on December 9, 2026, when the coupons were issued. Accounts created later may get different dates.",
    },
  ],
  qualifyNote:
    "Which coupon saves more depends on whether LitBuy limits the 40% discount. The wallet didn't show a maximum, and we haven't tested one at checkout. At fees of $8.82 or less, the $3.53 coupon is worth at least as much as 40%. At higher fees, 40% works out larger only if no maximum below the fixed coupon's value applies. Compare both totals on the payment screen before you pay. We also haven't confirmed whether coupons can be combined on one parcel, or what happens when a coupon is worth more than the fee.",
  checked:
    "17 shipping coupons, 0 product coupons; the values, minimums and dates above; the 40% coupon (no minimum, 30 days); where coupons appear (Wallet → Coupon → Shipping Coupon).",
  notChecked:
    "the 17th coupon's value; the pack's total value; any cap on the 40% coupon; whether coupons combine on one parcel; eligibility for existing accounts or by region.",
  shippingOnly: true,
  shippingOnlyNote: "Our wallet held only shipping coupons (Product Coupon: 0).",
  minimumNote: "Minimums in our check ranged from $0 to $883.33.",
  expiryNote: "In our check, 10 of the 11 fixed coupons with a visible date expired on December 31, 2026.",
  emailVerificationRequired: null,
  walletMenuPath: "Wallet → Coupon → Shipping Coupon",
  onePerParcel: null,
  existingAccountRule: null,
  multipleCouponsRule: null,
  validityNote:
    "In our December 9, 2026 check, the 40% shipping coupon was valid for 30 days (until January 8, 2027). 10 of the 11 fixed coupons whose dates were visible ran until December 31, 2026, and one $1.76 coupon until December 31, 2027. Four dates were cut off in our screenshots. Check the dates in your own wallet.",
  walletImages: [
    {
      src: "/coupons/litbuy-wallet-2026-12-09-1.webp",
      width: 576,
      height: 1067,
      alt: "LitBuy wallet on m.litbuy.com, Shipping Coupon tab showing 17 coupons and Product Coupon 0: USD 1.76 off (minimum $0, valid to Dec 31, 2027), 40% off (minimum $0, valid to Jan 8, 2027) and two USD 106.02 coupons (minimum $883.33)",
    },
    {
      src: "/coupons/litbuy-wallet-2026-12-09-2.webp",
      width: 574,
      height: 978,
      alt: "LitBuy wallet shipping coupons: two USD 42.40 coupons (minimum $353.23) and two USD 21.20 coupons (minimum $176.53)",
    },
    {
      src: "/coupons/litbuy-wallet-2026-12-09-3.webp",
      width: 590,
      height: 762,
      alt: "LitBuy wallet shipping coupons: two USD 16.96 coupons (minimum $141.19) and two USD 10.60 coupons (minimum $88.18)",
    },
    {
      src: "/coupons/litbuy-wallet-2026-12-09-4.webp",
      width: 570,
      height: 700,
      alt: "LitBuy wallet shipping coupons: two USD 4.24 coupons (minimum $35.17), USD 1.76 off and USD 3.53 off (minimum $0)",
    },
  ],
  galleryCaption: "Our LitBuy wallet on December 9, 2026: 16 of the 17 coupons are individually visible.",
};

export const LITBUY_OFFER_VERIFIED_ISO = LITBUY_OFFER_CHECK.verifiedIso;
export const LITBUY_OFFER_VERIFIED_COUNTRY = LITBUY_OFFER_CHECK.country;

export type LitbuyCouponRow = {
  coupon: string;
  discount: string;
  status: LitbuyCouponStatus;
  updated: string;
};

/** Date of the last genuine offer check, or null if none is recorded. */
export function getLitbuyCouponsLastUpdated(): string | null {
  return LITBUY_OFFER_CHECK.verifiedIso ? formatContentDate(LITBUY_OFFER_CHECK.verifiedIso) : null;
}

/** "Offer last verified … on a new account" only after the owner confirms it; otherwise a wallet check. */
export function getLitbuyCheckLine(): string | null {
  const date = getLitbuyCouponsLastUpdated();
  if (!date) return null;
  const where = LITBUY_OFFER_CHECK.country ?? (LITBUY_OFFER_CHECK.currency ? `${LITBUY_OFFER_CHECK.currency} wallet` : null);
  const suffix = where ? ` (${where})` : "";
  return LITBUY_OFFER_CHECK.accountConfirmedNewWithSmks
    ? `Offer last verified: ${date} on a new LitBuy account registered with code ${LITBUY_INVITE_CODE}${suffix}.`
    : `Coupon wallet checked: ${date}${suffix}.`;
}

export const cents = (usd: number) => Math.round(usd * 100);
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

/** Count and total of the fixed coupons seen, from the numeric pack. */
export function getLitbuyFixedCouponTotal(): { qty: number; total: string } | null {
  const fixed = LITBUY_OFFER_CHECK.fixedCoupons;
  if (fixed.length === 0) return null;
  return {
    qty: fixed.reduce((n, c) => n + c.qty, 0),
    total: usd(fixed.reduce((n, c) => n + cents(c.value) * c.qty, 0)),
  };
}

export type LitbuyQualifyBand = { fee: string; highest: string; fortyPercent: string };
/** Table B in integer cents; hi null = "or more". Locale pages format these themselves. */
export type LitbuyQualifyBandCents = { lo: number; hi: number | null; highest: number; fortyLo: number; fortyHi: number | null };

/**
 * Table B, computed in integer cents: one band per distinct fixed-coupon minimum, split where
 * 40% of the fee (before any cap) first exceeds that band's highest fixed coupon.
 */
export function getLitbuyQualifyBands(): LitbuyQualifyBand[] {
  return getLitbuyQualifyBandsCents().map((b) => ({
    fee: b.hi === null ? `${usd(b.lo)} or more` : `${usd(b.lo)} – ${usd(b.hi)}`,
    highest: usd(b.highest),
    fortyPercent: b.fortyHi === null ? `${usd(b.fortyLo)} or more` : `${usd(b.fortyLo)} – ${usd(b.fortyHi)}`,
  }));
}

export function getLitbuyQualifyBandsCents(): LitbuyQualifyBandCents[] {
  const fixed = LITBUY_OFFER_CHECK.fixedCoupons.map((c) => ({ v: cents(c.value), m: cents(c.minimum) }));
  if (fixed.length === 0) return [];
  const forty = (f: number) => Math.round((f * 4) / 10); // f*4 is even, so no .5 ties
  const starts = [...new Set(fixed.map((c) => Math.max(c.m, 1)))].sort((a, b) => a - b);
  const bands: LitbuyQualifyBandCents[] = [];
  starts.forEach((lo, i) => {
    const hi = i + 1 < starts.length ? starts[i + 1] - 1 : null;
    const highest = Math.max(...fixed.filter((c) => c.m <= lo).map((c) => c.v));
    const cross = Math.floor((highest * 10) / 4); // largest fee where 40% <= highest
    const ranges: [number, number | null][] =
      cross >= lo && (hi === null || cross < hi) ? [[lo, cross], [cross + 1, hi]] : [[lo, hi]];
    for (const [a, b] of ranges) {
      bands.push({ lo: a, hi: b, highest, fortyLo: forty(a), fortyHi: b === null ? null : forty(b) });
    }
  });
  return bands;
}

function rowStatus(check: RowCheck): LitbuyCouponStatus {
  return check ?? "Check at checkout";
}

export function getLitbuyCouponRows(): LitbuyCouponRow[] {
  const updated = getLitbuyCouponsLastUpdated() ?? "—";
  const { rows, accountConfirmedNewWithSmks } = LITBUY_OFFER_CHECK;
  return [
    {
      coupon: "LitBuy new-user coupon pack (registration)",
      discount: "17 shipping coupons (incl. the 40% coupon)",
      status: rowStatus(rows.welcomePack),
      updated,
    },
    {
      coupon: "LitBuy shipping coupon (referral link)",
      discount: "Up to 40% off international shipping",
      status: rowStatus(rows.shippingDiscount),
      updated,
    },
    {
      coupon: "LitBuy referral / invite code (SMKS)",
      discount: "Bundles welcome coupons + shipping discount",
      status: accountConfirmedNewWithSmks ? "Verified" : "Check at checkout",
      updated,
    },
    {
      coupon: "Free LitBuy account",
      discount: "QC photos, order tracking, verified buy links",
      status: rowStatus(rows.freeAccount),
      updated,
    },
  ];
}

/** Owner-approved 2026-12-09: meta ("Yes, new meta") and title (relayed by the SEO session; replaces the old "$-figure + 40% Off Promo" title). */
export const LITBUY_COUPONS_METADATA = {
  title: "Best LitBuy Coupon Codes (2026) | 40% Off Shipping",
  description:
    "We tested LitBuy coupon code SMKS on a new account: 17 shipping coupons, incl. 40% off shipping + $409.89 in fixed coupons. Original screenshots inside.",
  h1: "Best LitBuy Coupon Codes",
};

export const LITBUY_COUPONS_FAQS = [
  {
    question: "What are LitBuy coupons?",
    answer:
      "LitBuy coupons are registration and checkout discounts for LitBuy agent shoppers — typically a new-user welcome coupon pack plus shipping savings. On LitBuy Finds, the verified LitBuy coupons hub explains the current offer and links to official registration so you can confirm the live total before paying.",
  },
  {
    question: "What is the best LitBuy coupon code in 2026?",
    answer:
      "The best working LitBuy coupon on LitBuy Finds is code SMKS: our new test account received 17 shipping coupons, including 40% off international shipping and $409.89 in fixed-value coupons. Always check your own wallet and the live total at checkout.",
  },
  {
    question: "How do LitBuy coupon codes work?",
    answer:
      "Most LitBuy coupon value is unlocked at registration through a verified referral / invite link (invite code SMKS on this page). After signup, welcome coupons appear in your LitBuy account and shipping discounts apply at parcel checkout. Always confirm the live total on LitBuy before paying — third-party code dumps often list expired offers.",
  },
  {
    question: "Is there a working LitBuy promo code?",
    answer:
      "Yes. New users can claim the current LitBuy coupon by registering through the verified link on this page. The offer includes welcome coupons and a shipping discount — we re-check on a new account when a reader reports a code that stopped working.",
  },
  {
    question: "Does LitBuy give $500 in coupons when you register?",
    answer:
      "LitBuy's own new-user offer says 17 shipping coupons, including 40% off shipping; we didn't find a $500 figure on LitBuy's site. Our new SMKS test account received 17 shipping coupons: the 40% coupon plus 15 fixed-value coupons worth $409.89, and one more. The 17th isn't individually visible in our screenshots.",
  },
  {
    question: "What is the difference between a LitBuy coupon and referral code?",
    answer:
      "A referral code (invite code) is tied to registration — it can unlock welcome coupon packs and account credits. A coupon is usually applied at checkout for shipping or fees. On LitBuy, registration through a referral link often combines both into one working LitBuy coupon offer.",
  },
  {
    question: "How do LitBuy shipping discounts work?",
    answer:
      "Eligible new accounts can unlock up to 40% off international shipping when registering through the verified LitBuy coupon link on this page. Shipping lines, weight, and destination still determine the final fee — confirm the discounted total in LitBuy checkout before you submit a parcel.",
  },
  {
    question: "Do LitBuy coupons expire?",
    answer:
      `LitBuy coupon and promo offers can change by season, region, and account type. We update the comparison table when we re-verify offers. If your wallet or checkout does not show the expected coupons, check LitBuy's live promotions page.${LITBUY_OFFER_CHECK.validityNote ? ` ${LITBUY_OFFER_CHECK.validityNote}` : ""}`,
  },
  {
    question: "How are agent coupon updates tracked?",
    answer:
      "We verify the offer by registering a new LitBuy account with code SMKS and recording what the coupon wallet shows. The date of the last check is shown at the top of this page. When a reader reports a coupon that no longer works, we re-check before changing the table.",
  },
  {
    question: "How much can I save with a LitBuy coupon?",
    answer:
      "Our new test account received a 40% international shipping coupon (no minimum) plus fixed-value shipping coupons from $1.76 to $106.02. How much you save depends on your shipping fee and on which coupon applies. Product prices are separate; shipping is often the largest haul cost.",
  },
  {
    question: "Why use LitBuy Finds for coupon links?",
    answer:
      "We manually verify that LitBuy coupon links open the correct signup flow, update this page when offers change, and pair coupons with a searchable catalog of real finds, QC references, and LitBuy AI search.",
  },
  {
    question: "How do I use a LitBuy coupon?",
    answer:
      "Click the registration button on this page, create a LitBuy account, and confirm the welcome coupon pack and shipping discount appear at checkout before paying for your haul.",
  },
  {
    question: "What is a LitBuy invitation code?",
    answer: `A LitBuy invitation code (also called invite, referral, signup, or registration code) is entered when you create a LitBuy account. LitBuy Finds tracks invite ${LITBUY_INVITE_CODE} via the verified registration link on this page. For a focused walkthrough, see /litbuy-invite-code.`,
  },
  {
    question: "Where do I enter a LitBuy invite code?",
    answer:
      "Enter it during LitBuy registration — or open the verified signup button on this coupons hub so the invite attaches automatically. It is not usually typed as a freight coupon after your haul is already packed. Details: /litbuy-invite-code.",
  },
  {
    question: "Are there LitBuy coupons for new users in 2026?",
    answer:
      "Yes. Eligible new accounts can unlock the welcome coupon pack plus shipping savings when registering through the verified link on this page. Confirm the live total on LitBuy checkout — offers can vary by region and account type.",
  },
] as const;

/** §7 FAQs, each included only when the record supports its answer. */
export function getLitbuyVerifiedFaqs(): { question: string; answer: string }[] {
  const c = LITBUY_OFFER_CHECK;
  const faqs: { question: string; answer: string }[] = [];
  if (c.existingAccountRule) {
    faqs.push({ question: "Can I add code SMKS to an existing LitBuy account?", answer: c.existingAccountRule });
  }
  if (c.multipleCouponsRule) {
    faqs.push({ question: "Can I use more than one LitBuy coupon on one parcel?", answer: c.multipleCouponsRule });
  }
  return faqs;
}

/** All FAQs for the page and its FAQ schema: existing entries first, unchanged order. */
export function getLitbuyCouponsFaqs(): { question: string; answer: string }[] {
  return [...LITBUY_COUPONS_FAQS, ...getLitbuyVerifiedFaqs()];
}

export const LITBUY_COUPONS_INTERNAL_LINKS = [
  { href: "/", label: "Homepage" },
  { href: "/finds", label: "Finds hub" },
  { href: "/litbuy-finds", label: "LitBuy finds" },
  { href: "/litbuy-spreadsheet", label: "LitBuy spreadsheet" },
  { href: "/litbuy-invite-code", label: "LitBuy invite code" },
  { href: "/litbuy-discord", label: "LitBuy Discord" },
  { href: "/telegram-litbuy", label: "LitBuy Telegram" },
  { href: "/litbuy-shipping-coupon", label: "Shipping coupon guide" },
  { href: "/how-to-save-on-shipping", label: "Save on shipping" },
  { href: "/sneaker-finds", label: "Sneaker finds" },
  { href: "/clothing-finds", label: "Clothing finds" },
  { href: "/best-rep-finds", label: "Best rep finds" },
  { href: "/latest-finds", label: "Latest finds" },
  { href: "/guides", label: "Guides" },
  { href: "/litbuy-qc-photos", label: "QC photos guide" },
  { href: "/how-to-use-litbuy", label: "How to use LitBuy" },
] as const;

/** Post-coupon discovery links — turn coupon visitors into catalog browsers */
export const LITBUY_COUPONS_DISCOVERY_LINKS = [
  {
    href: "/latest-finds",
    label: "Latest LitBuy Finds",
    description: "New spreadsheet drops with photos and buy links",
  },
  {
    href: "/litbuy-spreadsheet",
    label: "LitBuy Spreadsheet",
    description: "Browse the organized catalog behind the sheet",
  },
  {
    href: "/collections/best-qc-approved-finds",
    label: "QC Finds",
    description: "Listings with QC photo references ready to compare",
  },
  {
    href: "/litbuy-qc",
    label: "QC photo guide",
    description: "How warehouse QC works before you ship",
  },
  {
    href: "/litbuy-finds",
    label: "LitBuy agent finds",
    description: "Curated products with verified LitBuy checkout links",
  },
  {
    href: "/kakobuy-finds",
    label: "Kakobuy finds",
    description: "Same catalog lane with Kakobuy agent links",
  },
  {
    href: "/oopbuy-finds",
    label: "OopBuy finds",
    description: "Browse finds with OopBuy checkout options",
  },
  {
    href: "/mulebuy-finds",
    label: "MuleBuy finds",
    description: "Agent finds for MuleBuy shoppers",
  },
] as const;

/** Trust strip (file 23 §2): every line is provable from the record. */
export function getLitbuyCouponsTrustSignals(): string[] {
  const c = LITBUY_OFFER_CHECK;
  const short = c.verifiedIso
    ? new Date(c.verifiedIso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    : null;
  return [
    ...(short && c.accountConfirmedNewWithSmks ? [`Tested on a new ${LITBUY_INVITE_CODE} account · ${short}`] : []),
    ...(c.walletImages.length > 0 ? ["Original wallet screenshots (cropped, not edited)"] : []),
    ...(c.pack.length > 0 ? ["Exact coupon values, minimums and expiry dates"] : []),
    "Independent · referral disclosed",
  ];
}

/** Page-local offer wording (file 23 §1). The shared LITBUY_COUPONS_OFFER feeds the frozen sitewide header and modal. */
export const LITBUY_COUPONS_PAGE_OFFER = {
  headline: "17 New-User Shipping Coupons, incl. 40% Off Shipping",
  ctaLabel: `Claim 40% Off Shipping with ${LITBUY_INVITE_CODE}`,
} as const;

export const LITBUY_COUPONS_CTA = {
  label: "Claim Your 40% Coupon",
  url: LITBUY_SIGNUP_URL,
  headline: LITBUY_COUPONS_OFFER.headline,
  description: LITBUY_COUPONS_OFFER.subline,
};
