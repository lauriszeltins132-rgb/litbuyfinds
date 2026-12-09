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
  welcomePack: "$500",
  welcomePackLabel: "Welcome coupon pack",
  shippingDiscount: "40% OFF",
  shippingDiscountLabel: "International shipping",
  headline: "$500 Coupon Pack + 40% Off Shipping",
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
  rows: { welcomePack: RowCheck; shippingDiscount: RowCheck; freeAccount: RowCheck };
  packIntro: string | null;
  /** Table A rows, copied exactly from the record. */
  pack: ReadonlyArray<{ coupon: string; qty: string; minimum: string; validity: string }>;
  packTotal: { qty: string; total: string } | null;
  packFootnotes: readonly string[];
  /** Table B: derived only from the minimums in Table A. */
  qualify: ReadonlyArray<{ fee: string; coupons: string; largest: string }>;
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
  packCashFaq: string | null;
  validityFaq: string | null;
  /** Appended to the existing "Do LitBuy coupons expire?" answer. */
  validityShort: string | null;
  walletImages: ReadonlyArray<{ src: string; width: number; height: number }>;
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
  accountConfirmedNewWithSmks: false,
  rows: { welcomePack: null, shippingDiscount: "Verified", freeAccount: null },
  packIntro:
    "This is what the LitBuy coupon wallet showed on December 9, 2026: 17 shipping coupons and 0 product coupons. The coupons cut the international shipping fee, not item prices. Each fixed coupon needs a minimum shipping fee. Below are the 16 coupons in our screenshots; one more wasn't captured.",
  pack: [
    { coupon: "40% off shipping", qty: "1", minimum: "$0", validity: "Jan 8, 2027, 30 days after issue" },
    { coupon: "$106.02 off", qty: "2", minimum: "$883.33", validity: "Dec 31, 2026*" },
    { coupon: "$42.40 off", qty: "2", minimum: "$353.23", validity: "Dec 31, 2026" },
    { coupon: "$21.20 off", qty: "2", minimum: "$176.53", validity: "Dec 31, 2026*" },
    { coupon: "$16.96 off", qty: "2", minimum: "$141.19", validity: "Dec 31, 2026" },
    { coupon: "$10.60 off", qty: "2", minimum: "$88.18", validity: "Dec 31, 2026*" },
    { coupon: "$4.24 off", qty: "2", minimum: "$35.17", validity: "Dec 31, 2026" },
    { coupon: "$3.53 off", qty: "1", minimum: "$0", validity: "not visible in our screenshot" },
    { coupon: "$1.76 off", qty: "2", minimum: "$0", validity: "one until Dec 31, 2026, one until Dec 31, 2027" },
    { coupon: "Not captured", qty: "1", minimum: "—", validity: "—" },
  ],
  packTotal: { qty: "15", total: "$409.89" },
  packFootnotes: [
    "* Expiry shown for one coupon of the pair; the second was cut off in our screenshot.",
    "LitBuy advertises up to $500. We captured $409.89 in fixed coupons plus the 40% coupon, and we'll update this when we've confirmed the last coupon.",
    "Dates are from our account created on December 9, 2026. Accounts created later may get different dates.",
  ],
  qualify: [
    { fee: "under $35.17", coupons: "$3.53, $1.76", largest: "$3.53" },
    { fee: "$35.17 – $88.17", coupons: "+ $4.24", largest: "$4.24" },
    { fee: "$88.18 – $141.18", coupons: "+ $10.60", largest: "$10.60" },
    { fee: "$141.19 – $176.52", coupons: "+ $16.96", largest: "$16.96" },
    { fee: "$176.53 – $353.22", coupons: "+ $21.20", largest: "$21.20" },
    { fee: "$353.23 – $883.32", coupons: "+ $42.40", largest: "$42.40" },
    { fee: "$883.33 or more", coupons: "+ $106.02", largest: "$106.02" },
  ],
  qualifyNote:
    "The 40% shipping coupon has no minimum, so it qualifies at any fee. Each fixed coupon is worth about 12% of its own minimum fee. For example, $10.60 on an $88.18 minimum. On paper, 40% is the larger discount at every fee in this table. The wallet didn't show a maximum discount for the 40% coupon, and we haven't tested one at checkout, so compare both totals on the payment screen before you pay. We haven't confirmed whether coupons can be combined on one parcel.",
  checked:
    "17 shipping coupons, 0 product coupons; the values, minimums and dates above; the 40% coupon (no minimum, 30 days); where coupons appear (Wallet → Coupon → Shipping Coupon).",
  notChecked:
    "the 17th coupon; the full $500 total; any cap on the 40% coupon; whether coupons combine on one parcel; eligibility for existing accounts or by region.",
  shippingOnly: true,
  shippingOnlyNote: "Our wallet held only shipping coupons (Product Coupon: 0).",
  minimumNote: "Minimums in our check ranged from $0 to $883.33.",
  expiryNote: "In our check most fixed coupons expired on Dec 31, 2026.",
  emailVerificationRequired: null,
  walletMenuPath: "Wallet → Coupon → Shipping Coupon",
  onePerParcel: null,
  existingAccountRule: null,
  multipleCouponsRule: null,
  packCashFaq:
    "No. In our December 9, 2026 check, the wallet held 17 shipping coupons and no product coupons. The 15 fixed coupons we captured total $409.89, and each needs a minimum shipping fee from $0 to $883.33. One more coupon wasn't captured, so we haven't confirmed the full $500.",
  validityFaq:
    "In our December 9, 2026 check, the 40% shipping coupon was valid for 30 days (until January 8, 2027). Most fixed coupons were valid until December 31, 2026, and one $1.76 coupon until December 31, 2027. Check the dates in your own wallet; accounts created later may differ.",
  validityShort:
    "In our December 9, 2026 check, the 40% shipping coupon was valid for 30 days (until January 8, 2027), and most fixed coupons until December 31, 2026.",
  walletImages: [
    { src: "/coupons/litbuy-wallet-2026-12-09-1.webp", width: 576, height: 1067 },
    { src: "/coupons/litbuy-wallet-2026-12-09-2.webp", width: 574, height: 978 },
    { src: "/coupons/litbuy-wallet-2026-12-09-3.webp", width: 590, height: 762 },
    { src: "/coupons/litbuy-wallet-2026-12-09-4.webp", width: 570, height: 700 },
  ],
  galleryCaption: "Our LitBuy coupon wallet on December 9, 2026 (16 of 17 coupons shown).",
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

function rowStatus(check: RowCheck): LitbuyCouponStatus {
  return check ?? "Check at checkout";
}

export function getLitbuyCouponRows(): LitbuyCouponRow[] {
  const updated = getLitbuyCouponsLastUpdated() ?? "—";
  const { rows, accountConfirmedNewWithSmks } = LITBUY_OFFER_CHECK;
  return [
    {
      coupon: "LitBuy new-user coupon pack (registration)",
      discount: "Up to $500 in welcome coupons",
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

export const LITBUY_COUPONS_METADATA = {
  title: "Best LitBuy Coupon Codes (2026) | $500 + 40% Off Promo",
  description:
    "Claim the working LitBuy coupon for 2026 — up to $500 in welcome coupons plus 40% off shipping when you register. Verified LitBuy coupon codes, promo offers and referral bonuses updated regularly.",
  h1: "Best LitBuy Coupon Codes",
  heroIntro:
    "This is the canonical LitBuy coupon page for litbuyfinds.io. New users who register through our verified link can unlock up to $500 in LitBuy welcome coupons plus up to 40% off international shipping. We track working LitBuy coupon codes and promo offers here — confirm the live discount on LitBuy checkout before paying.",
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
      "The best working LitBuy coupon on LitBuy Finds bundles a new-user welcome pack (up to $500 in coupons) with up to 40% off international shipping when you register through our verified referral link. LitBuy may show additional promo codes at checkout — always verify the live offer on litbuy.com.",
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
      "Eligible new accounts can receive up to $500 in LitBuy welcome coupons through the registration promotion linked on this page, plus shipping savings. The exact coupon breakdown appears in your LitBuy account after signup — confirm before your first haul.",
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
      `LitBuy coupon and promo offers can change by season, region, and account type. We update the comparison table when we re-verify offers. If checkout does not show the expected $500 pack or shipping discount, check LitBuy's live promotions page.${LITBUY_OFFER_CHECK.validityShort ? ` ${LITBUY_OFFER_CHECK.validityShort}` : ""}`,
  },
  {
    question: "How are agent coupon updates tracked?",
    answer:
      "We verify the offer by registering a new LitBuy account with code SMKS and recording what the coupon wallet shows. The date of the last check is shown at the top of this page. When a reader reports a coupon that no longer works, we re-check before changing the table.",
  },
  {
    question: "How much can I save with a LitBuy coupon?",
    answer:
      "New users may save with up to $500 in welcome coupons plus up to 40% off international shipping on registration. Product prices are separate — shipping is often the largest haul cost, so the shipping coupon alone can materially reduce your first parcel fee.",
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
  if (c.verifiedIso && c.packCashFaq) {
    faqs.push({ question: "Is the $500 LitBuy coupon pack cash?", answer: c.packCashFaq });
  }
  if (c.existingAccountRule) {
    faqs.push({ question: "Can I add code SMKS to an existing LitBuy account?", answer: c.existingAccountRule });
  }
  if (c.multipleCouponsRule) {
    faqs.push({ question: "Can I use more than one LitBuy coupon on one parcel?", answer: c.multipleCouponsRule });
  }
  if (c.verifiedIso && c.validityFaq) {
    faqs.push({ question: "How long are LitBuy coupons valid?", answer: c.validityFaq });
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

/** Trust signals limited to what we actually do; the dated one appears only after a recorded check. */
export function getLitbuyCouponsTrustSignals(): string[] {
  const date = getLitbuyCouponsLastUpdated();
  return [
    ...(date
      ? [
          LITBUY_OFFER_CHECK.accountConfirmedNewWithSmks
            ? `Offer checked on a new LitBuy account on ${date}`
            : `Coupon wallet checked on ${date}`,
        ]
      : []),
    "Coupon table changed only after a new check",
    `Registration link carries invite code ${LITBUY_INVITE_CODE}`,
    'Rows we couldn\'t confirm are marked "Check at checkout"',
  ];
}

export const LITBUY_COUPONS_CTA = {
  label: "Claim $500 Coupon + 40% Off",
  url: LITBUY_SIGNUP_URL,
  headline: LITBUY_COUPONS_OFFER.headline,
  description: LITBUY_COUPONS_OFFER.subline,
};
