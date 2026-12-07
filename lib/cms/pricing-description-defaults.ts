export const PRICING_PLAN_DESCRIPTION_DEFAULTS = {
  hobby: "For users getting started with AI Pine Script generation.",
  pro: "For traders and developers who want more Pine Script generations.",
  business: "For trading professionals needing high volume generations.",
  enterprise: "For enterprise teams needing scalable, high-volume generation.",
} as const;

export type PricingPlanDescriptionId = keyof typeof PRICING_PLAN_DESCRIPTION_DEFAULTS;

export function pricingPlanDescriptionDefault(
  planId: string | undefined,
): string | undefined {
  if (!planId) return undefined;
  return PRICING_PLAN_DESCRIPTION_DEFAULTS[
    planId as PricingPlanDescriptionId
  ];
}
