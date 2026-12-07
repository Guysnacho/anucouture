/**
 * Amounts are stored as integer minor units (cents, kobo) next to an ISO currency
 * code. Never multiply or divide by 100 by hand: the number of decimals depends on
 * the currency (JPY has none, KWD has three), and Intl knows each one.
 */
function digits(currency: string): number {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

/** 8500 + "USD" -> "$85.00". */
export function formatMoney(minor: number, currency: string, locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 10 ** digits(currency));
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`; // an unknown code: still say something true
  }
}

/** "85" or "85.00" + "USD" -> 8500. Null when it is not a plain non-negative amount. */
export function parseMoney(input: string, currency: string): number | null {
  const places = digits(currency);
  const match = /^(\d{1,7})(?:\.(\d*))?$/.exec(input.replace(/[$,\s]/g, ""));
  if (!match || (match[2]?.length ?? 0) > places) return null;
  return Number(match[1]) * 10 ** places + Number((match[2] ?? "").padEnd(places, "0") || 0);
}

/** 8500 + "USD" -> "85.00", for pre-filling a form field. */
export function moneyInput(minor: number, currency: string): string {
  const places = digits(currency);
  return (minor / 10 ** places).toFixed(places);
}
