/**
 * Client-safe currency entry point (spec: A6.1 · A8).
 * Re-exports ONLY the pure conversion and formatting functions from `lib/currency/convert.ts`.
 * Server-only exchange-rate lookups live in `lib/currency/rates.server.ts`.
 */
export {
  convertPrice,
  formatPrice,
  type ExchangeRateResult,
} from "@/lib/currency/convert";
