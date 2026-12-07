/**
 * PriceCalculator: computes the card numbers for each plan and builds the schema AggregateOffer / Offer /
 * UnitPriceSpecification nodes from the same numbers (spec: A6.5 · A7 · A8 · D6 · D14 · N16–N19).
 */
import type { PricingPlanId } from "@/app/lib/centralizedPricingPlans";
import { getRegionPath } from "@/config/regions";
import {
  calculateCardPriceForPlan,
  calculateDisplayPricing,
  type PlanCardPriceNumbers,
  type UsdTierPrices,
} from "@/lib/pricing/cardPrices";
import {
  AggregateOfferNode,
  type AggregateOfferInput,
} from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import { OfferNode } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import { UnitPriceSpecificationNode } from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import type {
  BuildOffersParams,
  IPriceCalculator,
} from "@/lib/schema/services/interfaces";

export class PriceCalculator implements IPriceCalculator {
  /** spec: Offer.price · UnitPriceSpecification.price · A8 · D6 · D14 */
  forPlan(
    planId: PricingPlanId,
    pricing: UsdTierPrices,
    exchangeRate?: number | null,
  ): PlanCardPriceNumbers {
    const rate =
      typeof exchangeRate === "number" && Number.isFinite(exchangeRate) && exchangeRate > 0
        ? exchangeRate
        : 1;
    return calculateCardPriceForPlan(planId, pricing, rate);
  }

  /** spec: A8 · shared card display pricing */
  displayPricing<T extends UsdTierPrices>(
    pricing: T,
    currencyContext?: { readonly exchangeRate: number } | null,
  ): T {
    return calculateDisplayPricing(pricing, currencyContext);
  }

  /**
   * Build the AggregateOfferInput for Home or Pricing (spec: A7 · A8 · D6 · D14 · N19).
   * When `pricing.source === "fallback"`, omits offers and logs a warning because the fallback prices are stale.
   */
  buildOffersInput(params: BuildOffersParams): AggregateOfferInput | null {
    const { region, pricing, plans, currencyContext, nodeContext } = params;

    if (pricing.source !== "live") {
      nodeContext.logger.warn(
        "offers omitted: pricing data came from fallback source",
        {
          template: nodeContext.template,
          canonicalUrl: nodeContext.canonicalUrl,
          node: "AggregateOffer",
          field: "offers",
        },
      );
      return null;
    }

    if (plans.length === 0) {
      nodeContext.logger.warn(
        "offers omitted: no plans on sale",
        {
          template: nodeContext.template,
          canonicalUrl: nodeContext.canonicalUrl,
          node: "AggregateOffer",
          field: "offers",
        },
      );
      return null;
    }

    const priceCurrency = currencyContext ? currencyContext.currency : "USD";
    const rate = currencyContext ? currencyContext.exchangeRate : 1;
    const offerUrl = nodeContext.ids.absolute(getRegionPath(region, "/pricing"));

    const offerNodes = plans.map((plan) => {
      const { monthly, yearly } = this.forPlan(plan.id, pricing, rate);
      const monthlyPrice = String(monthly);
      const yearlyPrice = String(yearly);

      const priceSpecification =
        monthly > 0
          ? [
              new UnitPriceSpecificationNode(nodeContext, {
                period: "monthly",
                price: monthlyPrice,
                priceCurrency,
              }),
              new UnitPriceSpecificationNode(nodeContext, {
                period: "yearly",
                price: yearlyPrice,
                priceCurrency,
              }),
            ]
          : undefined;

      return new OfferNode(nodeContext, {
        name: plan.title,
        price: monthlyPrice,
        priceCurrency,
        url: offerUrl,
        ...(priceSpecification ? { priceSpecification } : {}),
      });
    });

    return {
      priceCurrency,
      ...(currencyContext?.disclaimer ? { description: currencyContext.disclaimer } : {}),
      offers: offerNodes,
    };
  }

  /**
   * Build the AggregateOfferNode for Home or Pricing (spec: A7 · A8 · D6 · D14 · N19).
   */
  buildAggregateOfferNode(params: BuildOffersParams): AggregateOfferNode | null {
    const input = this.buildOffersInput(params);
    if (!input) return null;
    return new AggregateOfferNode(params.nodeContext, input);
  }
}
