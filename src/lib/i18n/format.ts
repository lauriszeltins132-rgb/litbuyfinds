/** Locale formatting for verified USD amounts and dates. Amounts stay in USD: that is what the wallet showed. */

/** 40900 → "409 $" style per locale; whole dollars drop the cents ("0 $"), as the wallet shows them. */
export function formatUsd(intl: string, cents: number): string {
  return new Intl.NumberFormat(intl, {
    style: "currency",
    currency: "USD",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** "2026-12-31" → "31. Dezember 2026" (de-DE). Read as a calendar date, so no time zone shift. */
export function formatDate(intl: string, iso: string): string {
  return new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`)
  );
}
