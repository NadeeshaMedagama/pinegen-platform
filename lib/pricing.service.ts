import { isPricingPlanAvailable } from "@/app/lib/centralizedPricingPlans";
import { serverLogger } from "./serverLogger";
import getConfig from "@/app/utils/config";
import { ENTERPRISE_PRICING_CONFIG } from "@/config/enterprise-pricing";

export type PricingDataSource = "live" | "fallback";

/**
 * Pricing Data Interface
 * Matches the structure expected by frontend components
 */
export interface PricingData {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
  enterpriseMonthly: number;
  enterpriseYearly: number;
  lastUpdated?: string;
  /** Whether all enabled paid tiers came live from `/tier-plan` or fell back to hardcoded defaults (spec: A6.5 · A8 · N19). */
  source?: PricingDataSource;
}

/**
 * Backend tier-plan response: single plan shape
 */
interface TierPlanItem {
  chatLimit: number;
  threadLimit: number;
  monthly: number;
  yearly: number;
  discount: number;
  maxHistoryTokens: number;
}

/**
 * Backend /tier-plan response structure
 */
interface TierPlanResponse {
  plans: {
    hobby?: TierPlanItem;
    pro?: TierPlanItem;
    business?: TierPlanItem;
    enterprise?: TierPlanItem;
  };
}

function hasValidTierPrices(tier: Partial<TierPlanItem> | undefined): boolean {
  return (
    typeof tier?.monthly === "number" &&
    Number.isFinite(tier.monthly) &&
    tier.monthly >= 0 &&
    typeof tier?.yearly === "number" &&
    Number.isFinite(tier.yearly) &&
    tier.yearly >= 0
  );
}

function hasLivePaidTiers(plans: TierPlanResponse["plans"]): boolean {
  if (isPricingPlanAvailable("pro") && !hasValidTierPrices(plans.pro)) {
    return false;
  }
  if (isPricingPlanAvailable("business") && !hasValidTierPrices(plans.business)) {
    return false;
  }
  if (isPricingPlanAvailable("enterprise") && !hasValidTierPrices(plans.enterprise)) {
    return false;
  }
  return true;
}

/**
 * Pricing Service
 *
 * Fetches pricing data from the backend /tier-plan endpoint.
 * Falls back to default pricing if the request fails.
 */
export class PricingService {
  /**
   * Fetch pricing data from backend /tier-plan endpoint
   *
   * @returns Promise<PricingData> - Pricing data for all plans
   */
  static async getPricing(): Promise<PricingData> {
    return PricingService.fetchPricingWith(fetch);
  }

  /**
   * Same as `getPricing()` with an injectable fetch function for hermetic unit tests.
   */
  static async fetchPricingWith(
    fetchFn: (input: string, init?: RequestInit & { next?: { revalidate?: number } }) => Promise<{
      ok: boolean;
      status: number;
      statusText: string;
      text(): Promise<string>;
      json(): Promise<unknown>;
    }>,
  ): Promise<PricingData> {
    const baseUrl =
      getConfig().BACKEND_URL || "http://localhost:8000";
    const url = `${baseUrl.replace(/\/$/, "")}/tier-plan`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetchFn(url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        next: { revalidate: 60 },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const body = await response.text();
        await serverLogger.warn(
          `tier-plan responded with ${response.status}: ${response.statusText}`,
          {
            module: "pricing.service",
            url,
            status: response.status,
            bodyPreview: body?.slice(0, 200) || undefined,
          }
        );
        return PricingService.getDefaultPricing();
      }

      let data: TierPlanResponse;
      try {
        data = (await response.json()) as TierPlanResponse;
      } catch (parseErr) {
        await serverLogger.error(
          "tier-plan response was not valid JSON",
          parseErr as Error,
          { module: "pricing.service", url }
        );
        return PricingService.getDefaultPricing();
      }

      if (!data?.plans) {
        await serverLogger.warn(
          "tier-plan response missing plans, using default pricing",
          { module: "pricing.service" }
        );
        return PricingService.getDefaultPricing();
      }

      const plans = data.plans;
      const allLive = hasLivePaidTiers(plans);
      if (!allLive) {
        await serverLogger.warn(
          "tier-plan response missing one or more enabled paid tiers; marking source as fallback",
          { module: "pricing.service" }
        );
      }

      const pricing: PricingData = {
        proMonthly: plans.pro?.monthly ?? 19,
        proYearly: plans.pro?.yearly ?? 183,
        businessMonthly: plans.business?.monthly ?? 90,
        businessYearly: plans.business?.yearly ?? 864,
        enterpriseMonthly:
          plans.enterprise?.monthly ?? ENTERPRISE_PRICING_CONFIG.monthly,
        enterpriseYearly:
          plans.enterprise?.yearly ?? ENTERPRISE_PRICING_CONFIG.yearly,
        lastUpdated: new Date().toISOString(),
        source: allLive ? "live" : "fallback",
      };

      if (
        typeof pricing.proMonthly !== "number" ||
        typeof pricing.proYearly !== "number" ||
        typeof pricing.businessMonthly !== "number" ||
        typeof pricing.businessYearly !== "number" ||
        typeof pricing.enterpriseMonthly !== "number" ||
        typeof pricing.enterpriseYearly !== "number"
      ) {
        throw new Error("Invalid pricing data structure");
      }

      return pricing;
    } catch (error) {
      const err = error as Error;
      const message =
        err?.message ||
        (typeof error === "string" ? error : "Unknown error");
      await serverLogger.error(
        `Error fetching pricing from backend /tier-plan: ${message}`,
        err,
        {
          module: "pricing.service",
          url: `${baseUrl.replace(/\/$/, "")}/tier-plan`,
        }
      );
      return PricingService.getDefaultPricing();
    }
  }

  /**
   * Get price for a specific plan and billing type
   *
   * @param planType - "pro" | "business"
   * @param billingType - "monthly" | "yearly"
   * @returns Promise<number> - Price in dollars
   */
  static async getPlanPrice(
    planType: "pro" | "business" | "enterprise",
    billingType: "monthly" | "yearly"
  ): Promise<number> {
    const pricing = await PricingService.getPricing();
    if (planType === "pro") {
      return billingType === "yearly" ? pricing.proYearly : pricing.proMonthly;
    }
    if (planType === "business") {
      return billingType === "yearly"
        ? pricing.businessYearly
        : pricing.businessMonthly;
    }
    return billingType === "yearly"
      ? pricing.enterpriseYearly
      : pricing.enterpriseMonthly;
  }

  /**
   * Get default pricing values (fallback)
   *
   * @returns PricingData - Default pricing structure
   */
  private static getDefaultPricing(): PricingData {
    return {
      proMonthly: 19,
      proYearly: 183,
      businessMonthly: 90,
      businessYearly: 864,
      enterpriseMonthly: ENTERPRISE_PRICING_CONFIG.monthly,
      enterpriseYearly: ENTERPRISE_PRICING_CONFIG.yearly,
      lastUpdated: new Date().toISOString(),
      source: "fallback",
    };
  }
}

// Export convenience functions for backward compatibility
export const getPricing = PricingService.getPricing;
export const getPlanPrice = PricingService.getPlanPrice;
