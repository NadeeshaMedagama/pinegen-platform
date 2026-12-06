/**
 * Server-only currency exchange-rate resolver (spec: A8 · D17 · N20).
 *
 * Chain for a target currency:
 * 1. USD → rate 1 (no API call).
 * 2. Pegged currencies (AED 3.6725, SAR 3.75) → official peg (no API call; Frankfurter returns 404 for both).
 * 3. Static build phase (`PINEGEN_STATIC_BUILD=1`) → refreshed static table, or null for unknown currencies.
 * 4. Live Frankfurter API (`https://api.frankfurter.dev/v1/latest?base=USD&symbols=...`) with a 3-second timeout
 *    and 24-hour Next.js ISR cache.
 * 5. On failure → refreshed static table (logs an error) → null for an unknown currency (so the page and schema fall back to USD).
 */
import "server-only";
import { ServerSchemaLogger, type SchemaLogger } from "@/lib/schema/core/logger";

export const FRANKFURTER_API = "https://api.frankfurter.dev/v1";
export const EXCHANGE_RATE_TIMEOUT_MS = 3000;
export const EXCHANGE_RATE_REVALIDATE_SECONDS = 86400;

export type ExchangeRateSource = "peg" | "live" | "static";

export interface ResolvedExchangeRate {
  readonly currency: string;
  readonly rate: number;
  readonly source: ExchangeRateSource;
  readonly rateDate?: string;
}

/**
 * Official USD pegs (spec: A4 D17 · A8).
 * Returned immediately without calling Frankfurter (which does not publish AED or SAR and returns HTTP 404).
 */
export const PEGGED_EXCHANGE_RATES: Readonly<Record<string, number>> = {
  AED: 3.6725,
  SAR: 3.75,
};

/**
 * Last-resort static exchange rates (USD base), refreshed from Frankfurter ECB reference rates (18–19 Nov 2026).
 * Used during static builds (`PINEGEN_STATIC_BUILD=1`) or when the live Frankfurter API is unavailable
 * (spec: A8 · D17 · N20).
 */
export const STATIC_BUILD_EXCHANGE_RATES: Readonly<Record<string, number>> = {
  AED: 3.6725,
  AUD: 1.4848,
  CAD: 1.4285,
  EUR: 0.91,
  GBP: 0.76038,
  PHP: 63.676,
  PLN: 4.0075,
  SAR: 3.75,
  SGD: 1.2888,
  THB: 33.84,
  TRY: 50.413,
  ZAR: 16.943,
};

export type FetchLike = (
  input: string,
  init?: RequestInit & { next?: { revalidate?: number } },
) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface ExchangeRateResolverDeps {
  readonly fetchFn?: FetchLike;
  readonly logger?: SchemaLogger;
  readonly now?: () => Date;
  readonly isStaticBuild?: () => boolean;
}

function defaultIsStaticBuild(): boolean {
  return (
    process.env.PINEGEN_STATIC_BUILD === "1" ||
    process.env.NEXT_PHASE === "phase-production-build"
  );
}

interface FrankfurterLatestResponse {
  amount?: number;
  base?: string;
  date?: string;
  rates?: Record<string, unknown>;
}

let defaultLogger: SchemaLogger | undefined;

function getDefaultLogger(): SchemaLogger {
  if (!defaultLogger) {
    defaultLogger = new ServerSchemaLogger();
  }
  return defaultLogger;
}

/**
 * Resolve the exchange rate from USD to `targetCurrency`, including its source (`peg`, `live`, `static`).
 * Returns `null` when the currency is unknown and no rate exists anywhere (spec: A8 · D17 · N20).
 */
export async function resolveExchangeRate(
  targetCurrency: string,
  deps: ExchangeRateResolverDeps = {},
): Promise<ResolvedExchangeRate | null> {
  const currency = (targetCurrency || "").trim().toUpperCase();
  if (!currency || !/^[A-Z]{3}$/.test(currency)) {
    return null;
  }

  if (currency === "USD") {
    return { currency: "USD", rate: 1, source: "peg" };
  }

  const peggedRate = PEGGED_EXCHANGE_RATES[currency];
  if (typeof peggedRate === "number") {
    return { currency, rate: peggedRate, source: "peg" };
  }

  const isStatic = (deps.isStaticBuild ?? defaultIsStaticBuild)();
  if (isStatic) {
    const staticRate = STATIC_BUILD_EXCHANGE_RATES[currency];
    if (typeof staticRate === "number") {
      return { currency, rate: staticRate, source: "static" };
    }
    return null;
  }

  const fetchFn: FetchLike = deps.fetchFn ?? (fetch as unknown as FetchLike);
  const logger = deps.logger ?? getDefaultLogger();
  const now = deps.now ?? (() => new Date());

  const url = `${FRANKFURTER_API}/latest?base=USD&symbols=${encodeURIComponent(currency)}`;

  try {
    const response = await fetchFn(url, {
      signal: AbortSignal.timeout(EXCHANGE_RATE_TIMEOUT_MS),
      next: { revalidate: EXCHANGE_RATE_REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      return resolveFallbackRate(currency, `Frankfurter HTTP ${response.status}`, logger);
    }

    const raw = (await response.json()) as FrankfurterLatestResponse;
    const rawRate = raw?.rates && typeof raw.rates === "object" ? raw.rates[currency] : undefined;
    const rate = typeof rawRate === "number" ? rawRate : Number(rawRate);

    if (!Number.isFinite(rate) || rate <= 0) {
      return resolveFallbackRate(
        currency,
        "Frankfurter response missing valid numeric rate",
        logger,
      );
    }

    const rateDate =
      typeof raw?.date === "string" && raw.date.trim() !== ""
        ? raw.date.trim()
        : now().toISOString().slice(0, 10);

    return { currency, rate, source: "live", rateDate };
  } catch (err) {
    const reason =
      err instanceof Error
        ? err.name && err.name !== "Error"
          ? `${err.name}: ${err.message}`
          : err.message
        : String(err);
    return resolveFallbackRate(currency, `Frankfurter fetch error: ${reason}`, logger);
  }
}

function resolveFallbackRate(
  currency: string,
  failureReason: string,
  logger: SchemaLogger,
): ResolvedExchangeRate | null {
  const staticRate = STATIC_BUILD_EXCHANGE_RATES[currency];
  if (typeof staticRate === "number") {
    logger.error(
      `using static fallback exchange rate for ${currency} (${staticRate}): ${failureReason}`,
      {
        currency,
        rate: staticRate,
        reason: failureReason,
      },
    );
    return {
      currency,
      rate: staticRate,
      source: "static",
    };
  }

  logger.warn(`no exchange rate available for unknown currency ${currency}: ${failureReason}`, {
    currency,
    reason: failureReason,
  });
  return null;
}

/**
 * Fetch the exchange rate from USD to the target currency.
 * Uses Next.js fetch cache with 24-hour revalidation and a 3-second timeout.
 *
 * Returns:
 * - `1` for `"USD"` (no conversion needed)
 * - Fixed official pegs for `"AED"` (`3.6725`) and `"SAR"` (`3.75`) without calling the API
 * - The live Frankfurter rate when available
 * - On failure: the static table rate (logged as an error), else `null` when no rate exists for the currency
 *   (spec: A8 · D17 · N20).
 */
export async function getExchangeRate(
  targetCurrency: string,
  deps: ExchangeRateResolverDeps = {},
): Promise<number | null> {
  const trimmed = (targetCurrency || "").trim().toUpperCase();
  if (!trimmed || trimmed === "USD") {
    return 1;
  }
  const resolved = await resolveExchangeRate(trimmed, deps);
  return resolved ? resolved.rate : null;
}
