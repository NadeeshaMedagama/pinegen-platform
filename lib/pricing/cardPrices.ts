/**
 * Pure, client-safe price card calculations shared by the UI price cards (`PricingSection.tsx`,
 * `HeroPricingSection.tsx`) and the schema platform (`PriceCalculator`, Offer nodes) (spec: A6.1 · A6.5 · A8 · D6 · D14).
 *
 * Rules:
 * - monthly = convertPrice(usdMonthly, rate)
 * - yearly total = convertPrice(usdYearly, rate)
 * - rate is 1 for USD (or when no currencyContext is present)
 * - Basic (`hobby`) is always 0 monthly and 0 yearly.
 */
import type { PricingPlanId } from "@/app/lib/centralizedPricingPlans";
import { convertPrice } from "@/lib/currency/convert";

export interface UsdTierPrices {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
  enterpriseMonthly: number;
  enterpriseYearly: number;
}

export interface PlanCardPriceNumbers {
  readonly monthly: number;
  readonly yearly: number;
}

/**
 * Convert a single plan's USD monthly and yearly amounts at the page's exchange rate.
 * spec: Offer.price · UnitPriceSpecification.price · A8 · D6 · D14
 */
export function calculatePlanCardPrice(
  usdMonthly: number,
  usdYearly: number,
  rate = 1,
): PlanCardPriceNumbers {
  if (!Number.isFinite(rate) || rate <= 0 || rate === 1) {
    return {
      monthly: usdMonthly,
      yearly: usdYearly,
    };
  }
  return {
    monthly: usdMonthly === 0 ? 0 : convertPrice(usdMonthly, rate),
    yearly: usdYearly === 0 ? 0 : convertPrice(usdYearly, rate),
  };
}

/**
 * Calculate the displayed card numbers (monthly and yearly total) for a specific plan id.
 * spec: Offer.price · A8 · D6 · D14
 */
export function calculateCardPriceForPlan(
  planId: PricingPlanId,
  pricing: UsdTierPrices,
  rate = 1,
): PlanCardPriceNumbers {
  if (planId === "hobby") {
    return { monthly: 0, yearly: 0 };
  }
  if (planId === "pro") {
    return calculatePlanCardPrice(pricing.proMonthly, pricing.proYearly, rate);
  }
  if (planId === "business") {
    return calculatePlanCardPrice(pricing.businessMonthly, pricing.businessYearly, rate);
  }
  return calculatePlanCardPrice(pricing.enterpriseMonthly, pricing.enterpriseYearly, rate);
}

/**
 * Convert all tier prices for the UI price cards (`PricingSection.tsx`, `HeroPricingSection.tsx`).
 * Preserves the exact object and numbers of the original inline `convertPrice` calls, including Enterprise
 * (spec: A8 · DECISIONS.md A7/A8 note 4).
 */
export function calculateDisplayPricing<T extends UsdTierPrices>(
  pricing: T,
  currencyContext?: { readonly exchangeRate: number } | null,
): T {
  if (!currencyContext || currencyContext.exchangeRate === 1) {
    return pricing;
  }
  const rate = currencyContext.exchangeRate;
  const pro = calculatePlanCardPrice(pricing.proMonthly, pricing.proYearly, rate);
  const business = calculatePlanCardPrice(pricing.businessMonthly, pricing.businessYearly, rate);
  const enterprise = calculatePlanCardPrice(
    pricing.enterpriseMonthly,
    pricing.enterpriseYearly,
    rate,
  );
  return {
    ...pricing,
    proMonthly: pro.monthly,
    proYearly: pro.yearly,
    businessMonthly: business.monthly,
    businessYearly: business.yearly,
    enterpriseMonthly: enterprise.monthly,
    enterpriseYearly: enterprise.yearly,
  };
}
