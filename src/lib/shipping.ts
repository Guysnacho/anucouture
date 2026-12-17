/*
 * Where we ship and what it costs, in US cents. Safe to import in the browser.
 *
 * THE AMOUNTS ARE PLACEHOLDERS. Put in the real prices, then set
 * SHIPPING_PRICES_CONFIRMED to true. Until then checkout works with a Stripe test
 * key only.
 */
export const SHIPPING_PRICES_CONFIRMED = false;

export const DESTINATIONS = {
  US: { name: "United States", shipping: { label: "USPS", amountMinor: 1000 } },
  NG: { name: "Nigeria", shipping: { label: "DHL (Nigeria)", amountMinor: 4000 } },
  GB: { name: "United Kingdom", shipping: { label: "DHL (United Kingdom)", amountMinor: 3500 } },
} as const;

export type CountryCode = keyof typeof DESTINATIONS;

export const isCountryCode = (value: string): value is CountryCode => Object.hasOwn(DESTINATIONS, value);
