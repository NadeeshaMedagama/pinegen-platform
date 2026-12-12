/** @jest-environment node */
/**
 * Proves that `lib/pricing/cardPrices.ts` produces the exact same numbers as the original inline
 * `convertPrice` code in `PricingSection.tsx` and `HeroPricingSection.tsx` across all 16 regions (spec: A8).
 */
import { regions, type RegionCode } from "@/config/regions";
import { convertPrice } from "@/lib/currency";
import {
  calculateCardPriceForPlan,
  calculateDisplayPricing,
  type UsdTierPrices,
} from "@/lib/pricing/cardPrices";

/** The exact inline calculation previously used in PricingSection.tsx (L1578–1591) and HeroPricingSection.tsx (L902–916). */
function legacyInlineDisplayPricing<T extends UsdTierPrices>(
  pricing: T,
  currencyContext: { exchangeRate: number } | null,
): T {
  if (!currencyContext || currencyContext.exchangeRate === 1) {
    return pricing;
  }
  const rate = currencyContext.exchangeRate;
  return {
    ...pricing,
    proMonthly: convertPrice(pricing.proMonthly, rate),
    proYearly: convertPrice(pricing.proYearly, rate),
    businessMonthly: convertPrice(pricing.businessMonthly, rate),
    businessYearly: convertPrice(pricing.businessYearly, rate),
    enterpriseMonthly: convertPrice(pricing.enterpriseMonthly, rate),
    enterpriseYearly: convertPrice(pricing.enterpriseYearly, rate),
  };
}

const SAMPLE_USD_PRICING: UsdTierPrices = {
  proMonthly: 39,
  proYearly: 375,
  // Fake Business prices in tests (spec: A8)
  businessMonthly: 120,
  businessYearly: 1200,
  enterpriseMonthly: 999,
  enterpriseYearly: 9990,
};

const FIXED_RATES_BY_REGION: Readonly<Record<RegionCode, number>> = {
  global: 1,
  us: 1,
  uk: 0.76038,
  au: 1.4848,
  sg: 1.2888,
  ca: 1.4285,
  nl: 0.91,
  fr: 0.91,
  pl: 4.0075,
  tr: 50.413,
  za: 16.943,
  ph: 63.676,
  th: 33.84,
  ae: 3.6725,
  sa: 3.75,
  ar: 3.6725,
};

describe("lib/pricing/cardPrices", () => {
  it("matches the legacy inline convertPrice numbers across all 16 regions", () => {
    const allRegions = Object.keys(regions) as RegionCode[];
    expect(allRegions).toHaveLength(16);

    for (const region of allRegions) {
      const cfg = regions[region];
      const rate = FIXED_RATES_BY_REGION[region];
      const currencyContext =
        cfg.pricingBaseUSD && cfg.currency !== "USD" ? { exchangeRate: rate } : null;

      const expected = legacyInlineDisplayPricing(SAMPLE_USD_PRICING, currencyContext);
      const actual = calculateDisplayPricing(SAMPLE_USD_PRICING, currencyContext);

      expect(actual).toEqual(expected);

      // Verify per-plan helper matches the same numbers
      const effectiveRate = currencyContext ? currencyContext.exchangeRate : 1;
      expect(calculateCardPriceForPlan("hobby", SAMPLE_USD_PRICING, effectiveRate)).toEqual({
        monthly: 0,
        yearly: 0,
      });
      expect(calculateCardPriceForPlan("pro", SAMPLE_USD_PRICING, effectiveRate)).toEqual({
        monthly: expected.proMonthly,
        yearly: expected.proYearly,
      });
      expect(calculateCardPriceForPlan("business", SAMPLE_USD_PRICING, effectiveRate)).toEqual({
        monthly: expected.businessMonthly,
        yearly: expected.businessYearly,
      });
      expect(calculateCardPriceForPlan("enterprise", SAMPLE_USD_PRICING, effectiveRate)).toEqual({
        monthly: expected.enterpriseMonthly,
        yearly: expected.enterpriseYearly,
      });
    }
  });

  it("returns the original pricing object reference when currencyContext is null or rate is 1", () => {
    expect(calculateDisplayPricing(SAMPLE_USD_PRICING, null)).toBe(SAMPLE_USD_PRICING);
    expect(calculateDisplayPricing(SAMPLE_USD_PRICING, { exchangeRate: 1 })).toBe(
      SAMPLE_USD_PRICING,
    );
  });
});
