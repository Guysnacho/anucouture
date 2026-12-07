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
