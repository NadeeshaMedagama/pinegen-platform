import { regions, type RegionCode } from "@/config/regions";
import {
  resolveExchangeRate,
  type ExchangeRateResolverDeps,
  type ExchangeRateSource,
  type ResolvedExchangeRate,
} from "@/lib/currency/rates.server";

export type PricingCurrencyContext = {
  currency: string;
  currencySymbol: string;
  exchangeRate: number;
  disclaimer: string;
  rateSource?: ExchangeRateSource;
};

export interface CurrencyContextRateProvider {
  readonly getRate: (currency: string) => Promise<ResolvedExchangeRate | null>;
}

export type CurrencyContextRateDeps =
  | ExchangeRateResolverDeps
  | CurrencyContextRateProvider;

function isRateProvider(
  deps: CurrencyContextRateDeps | undefined,
): deps is CurrencyContextRateProvider {
  return (
    deps !== undefined &&
    "getRate" in deps &&
    typeof deps.getRate === "function"
  );
}

/**
 * Single source of truth for building the currency conversion context and disclaimer for a regional
 * home or pricing page (spec: A6.5 · A8 · D6 · D17).
 * Returns `null` for USD regions (`global`, `us`), for unknown regions, or when no rate can be resolved for
 * the target currency (so both the price cards and the schema fall back to USD together).
 */
export async function buildPricingCurrencyContext(
  cmsLocale: string,
  deps?: CurrencyContextRateDeps,
): Promise<PricingCurrencyContext | null> {
  const normalized = (cmsLocale || "").trim().toLowerCase();
  const regionCode: RegionCode =
    (normalized as RegionCode) in regions ? (normalized as RegionCode) : "global";
  const regionConfig = regions[regionCode] ?? regions.global;

  if (!regionConfig.pricingBaseUSD || regionConfig.currency === "USD") {
    return null;
  }

  const resolved = isRateProvider(deps)
    ? await deps.getRate(regionConfig.currency)
    : await resolveExchangeRate(regionConfig.currency, deps);
  if (!resolved || !Number.isFinite(resolved.rate) || resolved.rate <= 0) {
    return null;
  }

  return {
    currency: regionConfig.currency,
    currencySymbol: regionConfig.currencySymbol,
    exchangeRate: resolved.rate,
    disclaimer:
      regionCode === "ar"
        ? "الأسعار معروضة بالدرهم الإماراتي (AED). تتم الفوترة بالدولار الأمريكي (USD)"
        : `Prices shown in ${regionConfig.currency}. Billed in USD`,
    rateSource: resolved.source,
  };
}
