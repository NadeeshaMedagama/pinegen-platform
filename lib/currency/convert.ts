/**
 * Pure, client-safe currency price conversion and formatting helpers (spec: A8 · D6).
 * Keep server-only exchange-rate lookups in `lib/currency/rates.server.ts` so client components can safely import
 * `convertPrice` and `formatPrice` through `lib/currency.ts`.
 */

export type ExchangeRateResult = {
  rate: number;
  currency: string;
  fetchedAt: number;
};

/**
 * Convert a USD price to the target currency, rounded to a sensible card value.
 * spec: Offer.price · A8 · D6
 * - Under 10: rounded to 0.1
 * - Under 100: rounded to a whole number
 * - 100 and above: rounded to the nearest 5
 */
export function convertPrice(usdPrice: number, rate: number): number {
  const converted = usdPrice * rate;
  if (converted < 10) return Math.round(converted * 10) / 10;
  if (converted < 100) return Math.round(converted);
  return Math.round(converted / 5) * 5;
}

/**
 * Format a converted price with currency symbol.
 * e.g. formatPrice(42, "A$") → "A$ 42"
 *      formatPrice(30, "£")  → "£ 30"
 */
export function formatPrice(
  convertedPrice: number,
  currencySymbol: string,
): string {
  return `${currencySymbol} ${convertedPrice}`;
}
