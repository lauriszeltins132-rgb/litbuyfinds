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

/** What one row looked like on the new-account check; null = not checked (renders "Check at checkout"). */
type RowCheck = "Verified" | "Not seen in our check" | null;

export type LitbuyOfferCheck = {
  /** YYYY-MM-DD of the new-account check. */
  verifiedIso: string | null;
  country: string | null;
  rows: { welcomePack: RowCheck; shippingDiscount: RowCheck; inviteCode: RowCheck; freeAccount: RowCheck };
  /** Coupon wallet contents, copied exactly (currency as shown). */
  pack: ReadonlyArray<{ coupon: string; minimum: string; validity: string }>;
  /** Sentence about the percentage coupon (minimum and cap), exactly as observed. */
  percentCouponNote: string | null;
  /** true only if the check confirmed coupons apply to international shipping, not item prices. */
  shippingOnly: boolean | null;
  emailVerificationRequired: boolean | null;
  /** Menu path to the coupon wallet, e.g. "Account → My coupons". */
  walletMenuPath: string | null;
  onePerParcel: boolean | null;
  /** Exact rule seen for adding an invite code to an existing account. */
  existingAccountRule: string | null;
  /** Exact rule seen for using more than one coupon on a parcel. */
  multipleCouponsRule: string | null;
  /** Validity as seen, e.g. "30 days from registration". */
  validity: string | null;
  walletImage: { src: string; width: number; height: number } | null;
};

/**
 * Set by hand from ~/gsc-reports/litbuyfinds/2026-12-09/22-litbuy-offer-verification-record.md.
 * Never derived from catalog sync or build time. Every null hides the text that depends on it.
 * TODO(owner verification): fill from the record before merge; the merge-gate test fails until verifiedIso is set.
 */
export const LITBUY_OFFER_CHECK: LitbuyOfferCheck = {
  verifiedIso: null,
  country: null,
  rows: { welcomePack: null, shippingDiscount: null, inviteCode: null, freeAccount: null },
  pack: [],
  percentCouponNote: null,
  shippingOnly: null,
  emailVerificationRequired: null,
  walletMenuPath: null,
  onePerParcel: null,
  existingAccountRule: null,
  multipleCouponsRule: null,
  validity: null,
  walletImage: null,
};

export const LITBUY_OFFER_VERIFIED_ISO = LITBUY_OFFER_CHECK.verifiedIso;
export const LITBUY_OFFER_VERIFIED_COUNTRY = LITBUY_OFFER_CHECK.country;

export type LitbuyCouponRow = {
  coupon: string;
  discount: string;
  status: LitbuyCouponStatus;
  updated: string;
};

/** Date of the last genuine new-account offer check, or null if none is recorded. */
export function getLitbuyCouponsLastUpdated(): string | null {
  return LITBUY_OFFER_CHECK.verifiedIso ? formatContentDate(LITBUY_OFFER_CHECK.verifiedIso) : null;
}

function rowStatus(check: RowCheck): LitbuyCouponStatus {
  return check ?? "Check at checkout";
}

export function getLitbuyCouponRows(): LitbuyCouponRow[] {
  const updated = getLitbuyCouponsLastUpdated() ?? "—";
  const { rows } = LITBUY_OFFER_CHECK;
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
      status: rowStatus(rows.inviteCode),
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
      `LitBuy coupon and promo offers can change by season, region, and account type. We update the comparison table when we re-verify offers. If checkout does not show the expected $500 pack or shipping discount, check LitBuy's live promotions page.${
      LITBUY_OFFER_CHECK.verifiedIso && LITBUY_OFFER_CHECK.validity
        ? ` In our ${formatContentDate(LITBUY_OFFER_CHECK.verifiedIso)} check, coupons were valid for ${LITBUY_OFFER_CHECK.validity}.`
        : ""
    }`,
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
  const date = c.verifiedIso ? formatContentDate(c.verifiedIso) : null;
  const faqs: { question: string; answer: string }[] = [];
  if (date && c.pack.length > 0) {
    faqs.push({
      question: "Is the $500 LitBuy coupon pack cash?",
      answer: `No. It's a set of shipping coupons. Each needs a minimum shipping spend and expires; see the pack table above, verified ${date}.`,
    });
  }
  if (c.existingAccountRule) {
    faqs.push({ question: "Can I add code SMKS to an existing LitBuy account?", answer: c.existingAccountRule });
  }
  if (c.multipleCouponsRule) {
    faqs.push({ question: "Can I use more than one LitBuy coupon on one parcel?", answer: c.multipleCouponsRule });
  }
  if (date && c.validity) {
    faqs.push({
      question: "How long are LitBuy coupons valid?",
      answer: `In our ${date} check: ${c.validity}. Check the expiry shown in your own coupon wallet.`,
    });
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
    ...(date ? [`Offer checked on a new LitBuy account on ${date}`] : []),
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
