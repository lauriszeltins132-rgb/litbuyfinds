/**
 * German copy for /de/litbuy-gutscheine, from ~/gsc-reports/litbuyfinds/2026-12-09/30-de-litbuy-gutscheine-draft.md.
 * Every number and date comes from LITBUY_OFFER_CHECK, so a re-verification updates this page together
 * with /litbuy-coupons. Amounts stay in USD (owner decision A6).
 */
import { LITBUY_INVITE_CODE } from "@/lib/constants";
import { formatDate, formatUsd } from "@/lib/i18n/format";
import { LOCALES } from "@/lib/i18n/locales";
import {
  LITBUY_OFFER_CHECK,
  cents,
  getLitbuyFixedCouponTotal,
  getLitbuyQualifyBandsCents,
} from "@/lib/litbuy-coupons-page";

const L = LOCALES.de;
export const DE_GUTSCHEINE_PATH = L.pages.coupons;

const check = LITBUY_OFFER_CHECK;
const usd = (c: number) => formatUsd(L.bcp47, c);
const date = (iso: string) => formatDate(L.bcp47, iso);
/** "40 %" with a no-break space, German style. */
const pct = (n: number) => `${n} %`;

const CODE = LITBUY_INVITE_CODE;
const COUNT = check.walletCount ?? 0;
const PERCENT = check.percentCoupon;
const FIXED = getLitbuyFixedCouponTotal();
const FIXED_QTY = FIXED?.qty ?? 0;
const FIXED_TOTAL = usd(check.fixedCoupons.reduce((n, c) => n + cents(c.value) * c.qty, 0));
/** Coupons in the wallet count that aren't the percentage coupon or a visible fixed coupon. */
const OTHER = Math.max(COUNT - (PERCENT ? 1 : 0) - FIXED_QTY, 0);
const MINIMUMS = check.fixedCoupons.map((c) => cents(c.minimum));
const MIN_LOW = usd(Math.min(...MINIMUMS));
const MIN_HIGH = usd(Math.max(...MINIMUMS));
const VERIFIED = check.verifiedIso ? date(check.verifiedIso) : null;
const PCT = PERCENT ? pct(PERCENT.percent) : "";
/** "40-%-Gutschein" (German compound with a symbol). */
const PCT_COUPON = PERCENT ? `${PERCENT.percent}-%-Gutschein` : "";
/** " Die meisten festen Gutscheine liefen bis X, einer über Y bis Z." from the visible dates. */
const FIXED_EXPIRY = (() => {
  const dates = check.fixedCoupons.flatMap((c) => c.validUntil);
  if (dates.length === 0) return "";
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d, (counts.get(d) ?? 0) + 1);
  const main = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  const outliers = check.fixedCoupons.flatMap((c) =>
    c.validUntil.filter((d) => d !== main).map((d) => `einer über ${usd(cents(c.value))} bis ${date(d)}`)
  );
  return ` Die meisten festen Gutscheine liefen bis ${date(main)}${outliers.length ? `, ${outliers.join(", ")}` : ""}.`;
})();
const BANDS = getLitbuyQualifyBandsCents();
const FIRST_BAND = BANDS[0];

export const DE_GUTSCHEINE_METADATA = {
  title: `LitBuy Gutschein & Gutscheincode 2026: ${PCT} auf den Versand`,
  description: `Wir haben den LitBuy Einladungscode ${CODE} mit einem neuen Konto getestet: ${COUNT} Versandgutscheine, darunter ${PCT} Rabatt auf den Versand. Mit Original-Screenshots.`,
  h1: `LitBuy Gutscheine: ${PCT} auf den Versand, selbst getestet`,
};

export const DE_HERO = {
  eyebrow: VERIFIED ? `Geprüft am ${VERIFIED} mit einem neuen LitBuy-Konto` : null,
  /** Lead paragraph parts: [text, bold?]. */
  lead: [
    ["Mit dem Einladungscode ", false],
    [CODE, true],
    [" hat unser neues LitBuy-Konto ", false],
    [`${COUNT} Versandgutscheine`, true],
    [" bekommen, darunter einen Gutschein über ", false],
    [`${PCT} auf den internationalen Versand`, true],
    [" ohne Mindestbetrag.", false],
  ] as const,
  /** Shown from sm up (mobile keeps the claim button above the fold); also stated in Table A notes and FAQ 3. */
  leadMore: "Die Gutscheine senken die Versandgebühr, nicht die Artikelpreise.",
  checkLine: VERIFIED
    ? `Angebot zuletzt geprüft: ${VERIFIED}, mit einem neuen LitBuy-Konto, registriert mit dem Code ${CODE}${check.currency ? ` (${check.currency}-Wallet)` : ""}.`
    : null,
};

/** Ticket card and sticky bar (CouponPageOffer), German. */
const exampleCoupons = [...check.fixedCoupons]
  .filter((c) => c.minimum > 0)
  .sort((a, b) => a.minimum - b.minimum);
const EXAMPLES = [exampleCoupons[0], exampleCoupons[exampleCoupons.length - 2]].filter(Boolean);

export const DE_OFFER_CARD = {
  eyebrow: `Neukunden-Angebot mit Code ${CODE}`,
  big: PCT,
  bigSuffix: "auf den Versand",
  packLine: COUNT ? `1 von ${COUNT} Versandgutscheinen` : null,
  chips: ["Kein Mindestbetrag", PERCENT ? `${PERCENT.validDays} Tage gültig` : null, "Neue Konten"].filter(
    (c): c is string => Boolean(c)
  ),
  chipsLabel: "Bedingungen des Gutscheins",
  inviteLabel: "Einladungscode",
  copy: "Kopieren",
  copied: "Kopiert!",
  copiedAnnouncement: `Code ${CODE} kopiert`,
  claim: `${PCT} Versandrabatt sichern →`,
  stickyText: `${PCT} auf den Versand · Werbung`,
  stickyClaim: `${PCT} Versandrabatt sichern`,
  underCta: "Der Code ist über den Link schon eingetragen.",
  // Advertising label next to every affiliate CTA (German labelling of commercial content).
  adLabel: "Werbung: Affiliate-Link. Wir erhalten ggf. eine Provision, dein Preis bleibt gleich.",
  other:
    FIXED && COUNT
      ? {
          lead: `Die anderen ${COUNT - 1}:`,
          text: `${FIXED_QTY} feste Gutscheine im Wert von`,
          total: FIXED_TOTAL,
          rest: `(jeder gilt ab einem Mindest-Versandbetrag, z. B. ${EXAMPLES.map(
            (c) => `${usd(cents(c.value))} ab ${usd(cents(c.minimum))}`
          ).join(", ")})${OTHER ? ` + ${OTHER} weiterer` : ""}.`,
          link: "Alle Mindestbeträge ansehen →",
        }
      : null,
};

export const DE_PACK = {
  heading: `Was du mit dem Code ${CODE} bekommst`,
  columns: ["Gutschein", "Anzahl", "Mindest-Versandbetrag", "Gültig bis (in unserem Konto)"],
  rows: [
    ...(PERCENT
      ? [
          {
            coupon: `${pct(PERCENT.percent)} auf den Versand`,
            qty: "1",
            minimum: usd(cents(PERCENT.minimum)),
            validity: `${date(PERCENT.validUntil)} (${PERCENT.validDays} Tage)`,
          },
        ]
      : []),
    ...check.fixedCoupons.map((c) => ({
      coupon: `${usd(cents(c.value))} Rabatt`,
      qty: String(c.qty),
      minimum: usd(cents(c.minimum)),
      validity: c.validUntil.length ? c.validUntil.map(date).join(" und ") : "nicht sichtbar",
    })),
    ...(OTHER ? [{ coupon: `${OTHER} weiterer Gutschein`, qty: String(OTHER), minimum: "–", validity: "–" }] : []),
  ],
  notes: [
    `Die ${FIXED_QTY} festen Gutscheine aus unseren Screenshots ergeben zusammen ${FIXED_TOTAL}.${OTHER ? ` Der ${COUNT}. Gutschein ist auf den Screenshots nicht einzeln zu sehen.` : ""}`,
    VERIFIED
      ? `Die Daten stammen aus unserem Konto vom ${VERIFIED}. Wer sich später registriert, kann andere Ablaufdaten bekommen.`
      : null,
    check.shippingOnly ? "In unserer Wallet gab es nur Versandgutscheine (Produktgutscheine: 0)." : null,
  ].filter((n): n is string => Boolean(n)),
};

// NO-500 BLOCK START: the only place the 500-dollar figure may appear in src (no-500-claims.test.ts).
export const DE_NO_500 = {
  heading: "Warum wir nicht von „500 $ Gutscheinen“ sprechen",
  body: `Im Netz findest du Angaben zu einem Gutscheinpaket über 500 $. LitBuys eigenes Neukunden-Angebot nennt ${COUNT} Versandgutscheine inklusive ${PCT} auf den Versand, aber keinen Gesamtwert. In unserem Test-Konto waren die sichtbaren festen Gutscheine zusammen ${FIXED_TOTAL} wert, und jeder davon gilt erst ab einem Mindestbetrag für den Versand. Welcher Gutschein bei deinem Paket mehr spart, zeigt die Tabelle im nächsten Abschnitt.`,
  faq: {
    question: "Bekomme ich wirklich Gutscheine über 500 $?",
    answer: `Eine Summe von 500 $ haben wir auf LitBuys Seite nicht gefunden. Die ${FIXED_QTY} sichtbaren festen Gutscheine in unserem Konto ergaben ${FIXED_TOTAL}, dazu kamen der ${PCT_COUPON}${OTHER ? " und ein weiterer Gutschein" : ""}.`,
  },
};
// NO-500 BLOCK END

export const DE_COMPARE = {
  heading: `${PCT} oder fester Gutschein?`,
  body: FIRST_BAND?.hi
    ? `Was mehr spart, hängt von deiner Versandgebühr ab. Bei Versandkosten bis ${usd(FIRST_BAND.hi)} ist der ${usd(FIRST_BAND.highest).replace(/ /g, "-")}-Gutschein mindestens so viel wert wie ${PCT}. Bei höheren Gebühren ist ${PCT} nur dann besser, wenn LitBuy den Rabatt nicht unterhalb des festen Gutscheins deckelt. Eine Obergrenze haben wir in der Wallet nicht gesehen, an der Kasse aber auch nicht getestet. Vergleiche beide Beträge auf der Bezahlseite, bevor du zahlst.`
    : null,
  columns: ["Versandgebühr", "Höchster fester Gutschein", `${PCT} davon`],
  rows: BANDS.map((b) => ({
    fee: b.hi === null ? `ab ${usd(b.lo)}` : `${usd(b.lo)} – ${usd(b.hi)}`,
    highest: usd(b.highest),
    forty: b.fortyHi === null ? `ab ${usd(b.fortyLo)}` : `${usd(b.fortyLo)} – ${usd(b.fortyHi)}`,
  })),
};

const WALLET = check.walletMenuPath ? `„${check.walletMenuPath}“` : "deiner Wallet";

export const DE_STEPS = {
  heading: "So löst du den Gutschein ein",
  steps: [
    {
      lead: "Registrieren:",
      text: `Öffne den Link auf dieser Seite. Der Einladungscode ${CODE} ist schon eingetragen. Du kannst ihn bei der Registrierung auch selbst ins Feld für den Einladungscode eingeben.`,
    },
    {
      lead: "Gutscheine finden:",
      text: `Nach der Anmeldung liegen sie in der Wallet unter ${WALLET} (LitBuy zeigt die Menüs auf Englisch).`,
    },
    { lead: "Bestellen:", text: "Kaufe deine Artikel und lass sie ins LitBuy-Lager schicken." },
    {
      lead: "Versand bezahlen:",
      text: "Wähle beim Versand des Pakets den Gutschein aus und prüfe den Endbetrag, bevor du bezahlst.",
    },
  ],
};

export const DE_TRUST = {
  heading: "Was wir geprüft haben, und was nicht",
  checked: `${COUNT} Versandgutscheine, 0 Produktgutscheine; die Werte, Mindestbeträge und Daten oben; der ${PCT_COUPON} (kein Mindestbetrag, ${PERCENT?.validDays ?? 30} Tage gültig); wo die Gutscheine erscheinen (${check.walletMenuPath ?? "Wallet"}).`,
  notChecked: `den Wert des ${COUNT}. Gutscheins; den Gesamtwert des Pakets; eine mögliche Obergrenze beim ${PCT_COUPON}; ob sich Gutscheine auf einem Paket kombinieren lassen; ob bestehende Konten oder bestimmte Länder ausgeschlossen sind.`,
};

/** German alt texts for the four wallet screenshots, by image path (file 30, Gallery). */
export const DE_WALLET_ALTS: Record<string, string> = {
  "/coupons/litbuy-wallet-2026-12-09-1.webp":
    "LitBuy-Wallet auf m.litbuy.com, Reiter „Shipping Coupon“ mit 17 Gutscheinen und „Product Coupon 0“: 1,76 $ Rabatt (ab 0 $, gültig bis 31.12.2027), 40 % Rabatt (ab 0 $, gültig bis 8.1.2027) und zwei Gutscheine über 106,02 $ (ab 883,33 $)",
  "/coupons/litbuy-wallet-2026-12-09-2.webp":
    "LitBuy-Wallet, Versandgutscheine: zwei über 42,40 $ (ab 353,23 $) und zwei über 21,20 $ (ab 176,53 $)",
  "/coupons/litbuy-wallet-2026-12-09-3.webp":
    "LitBuy-Wallet, Versandgutscheine: zwei über 16,96 $ (ab 141,19 $) und zwei über 10,60 $ (ab 88,18 $)",
  "/coupons/litbuy-wallet-2026-12-09-4.webp":
    "LitBuy-Wallet, Versandgutscheine: zwei über 4,24 $ (ab 35,17 $), 1,76 $ und 3,53 $ (ab 0 $)",
};

export const DE_GALLERY = {
  caption: VERIFIED
    ? `Unsere LitBuy-Wallet am ${VERIFIED}: ${COUNT - OTHER} der ${COUNT} Gutscheine sind einzeln zu sehen.`
    : null,
  swipeHint: `Wische für alle ${check.walletImages.length} Screenshots →`,
  openLabel: (i: number, n: number) => `Screenshot ${i} von ${n} in voller Größe öffnen`,
};

export const DE_FAQS: { question: string; answer: string }[] = [
  {
    question: "Gibt es einen funktionierenden LitBuy Gutscheincode?",
    answer: `Ja. Mit dem Einladungscode ${CODE} hat unser neues Konto${VERIFIED ? ` am ${VERIFIED}` : ""} ${COUNT} Versandgutscheine bekommen, darunter ${PCT} auf den internationalen Versand. Prüfe die Gutscheine in deiner eigenen Wallet, bevor du bezahlst.`,
  },
  {
    question: "Ist der Einladungscode dasselbe wie ein Gutscheincode?",
    answer:
      "Bei LitBuy gibst du keinen klassischen Rabattcode an der Kasse ein. Der Einladungscode (Invite Code) wird bei der Registrierung eingetragen, und die Gutscheine landen danach automatisch in deiner Wallet.",
  },
  {
    question: "Gilt der Gutschein auch für die Artikel?",
    answer: `Nein. In unserem Test waren alle ${COUNT} Gutscheine Versandgutscheine. Sie senken die Versandgebühr für dein Paket, nicht den Preis der Artikel.`,
  },
  {
    question: `Wie lange ist der ${PCT_COUPON} gültig?`,
    answer: PERCENT
      ? `In unserem Konto ${PERCENT.validDays} Tage ab Registrierung (bis ${date(PERCENT.validUntil)}).${FIXED_EXPIRY}`
      : "",
  },
  {
    question: "Brauche ich einen Mindestbestellwert?",
    answer: `Für den ${PCT_COUPON} nicht. Die festen Gutscheine gelten ab einem Mindestbetrag für den Versand, in unserem Test von ${MIN_LOW} bis ${MIN_HIGH}.`,
  },
  DE_NO_500.faq,
  {
    question: "Kann ich den Code für ein bestehendes Konto nutzen?",
    answer:
      "Das haben wir nicht getestet. Der Code wird bei der Registrierung eingetragen. Unser Test lief mit einem neuen Konto.",
  },
  {
    question: "Wo finde ich meine Gutscheine?",
    answer: `In der LitBuy-Wallet unter ${WALLET}.`,
  },
];

export const DE_FOOTER = {
  faqHeading: "Häufige Fragen",
  disclosureLead: "Werbehinweis:",
  disclosure: `Die Registrierungslinks auf dieser Seite enthalten unseren Einladungscode ${CODE}. Wenn du dich darüber registrierst, erhalten wir möglicherweise eine Provision. Für dich ändert sich am Preis nichts. LitBuy Finds ist eine unabhängige Seite und gehört nicht zu LitBuy.`,
  /** Rendered with lang="en" and no hreflang (no incomplete hreflang, owner rule). */
  englishVersion: { lead: "English version:", label: "LitBuy coupon codes", href: "/litbuy-coupons" },
  links: [
    { label: "LitBuy Spreadsheet (Englisch)", href: "/litbuy-spreadsheet" },
    { label: "LitBuy Einladungscode (Englisch)", href: "/litbuy-invite-code" },
  ],
  breadcrumbLabel: "Brotkrümelnavigation",
  breadcrumbHome: "LitBuy Finds",
  breadcrumbPage: "LitBuy Gutscheine",
};
