import type { CurrencyCode } from "./constants";
import { EXCHANGE_RATES } from "./constants";

export function convertFromUsd(
  usd: number | null,
  currency: CurrencyCode
): number | null {
  if (usd === null) return null;
  if (currency === "USD") return usd;
  if (currency === "EUR") return usd * EXCHANGE_RATES.EUR;
  return usd * EXCHANGE_RATES.CNY;
}

export function formatPrice(
  usd: number | null,
  currency: CurrencyCode
): string {
  if (usd === null) return "—";

  const value = convertFromUsd(usd, currency);
  if (value === null) return "—";

  const symbols: Record<CurrencyCode, string> = {
    USD: "$",
    EUR: "€",
    CNY: "¥",
  };

  // Converted prices use fixed rates, so they are marked as approximate.
  const approx = currency === "USD" ? "" : "≈";
  return `${approx}${symbols[currency]}${value.toFixed(2)}`;
}

/** Time zones of countries (and microstates) that pay in euros. */
const EUROZONE_TIME_ZONES = new Set([
  "Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zagreb", "Asia/Nicosia",
  "Asia/Famagusta", "Europe/Tallinn", "Europe/Helsinki", "Europe/Mariehamn", "Europe/Paris",
  "Europe/Berlin", "Europe/Busingen", "Europe/Athens", "Europe/Dublin", "Europe/Rome",
  "Europe/Riga", "Europe/Vilnius", "Europe/Luxembourg", "Europe/Malta", "Europe/Amsterdam",
  "Europe/Lisbon", "Atlantic/Madeira", "Atlantic/Azores", "Europe/Bratislava",
  "Europe/Ljubljana", "Europe/Madrid", "Africa/Ceuta", "Atlantic/Canary", "Europe/Monaco",
  "Europe/San_Marino", "Europe/Vatican", "Europe/Andorra", "Europe/Podgorica",
]);

type StoredCurrency = { currency?: CurrencyCode; currencyChosen?: boolean } | null;

/**
 * Currency to show on load. A choice the visitor made always wins. Otherwise EUR for
 * eurozone time zones, else USD. Old saved prefs stored "USD" even when nobody chose it,
 * so only a stored non-USD value (or one flagged as chosen) counts as a choice.
 */
export function initialCurrency(
  stored: StoredCurrency,
  timeZone: string | undefined
): { currency: CurrencyCode; chosen: boolean } {
  if (stored?.currency && (stored.currencyChosen || stored.currency !== "USD")) {
    return { currency: stored.currency, chosen: true };
  }
  return {
    currency: timeZone && EUROZONE_TIME_ZONES.has(timeZone) ? "EUR" : "USD",
    chosen: false,
  };
}
