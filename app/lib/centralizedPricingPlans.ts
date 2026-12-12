/**
 * Central registry for public pricing tiers (hobby + paid Paddle/Stripe tiers).
 *
 * Edit `PRICING_PLAN_REGISTRY` only here: `disabled: true` omits a tier from pricing UI
 * entirely (no card/column), blocks new checkout (client + `/api/paddle-checkout` +
 * subscription `/api/auth/checkout-session`), and redirects `/paddle-checkout` with ?plan= to /pricing.
 *
 * Tier **rank** here drives downgrade gating in `@/lib/pricingPlanRules` (`planTierRank`)
 * even when a row is `disabled`, so ordering stays stable. Combine with
 * `isPricingPlanAvailable` in UI to hide tiers entirely.
 */

export type PricingPlanId = "hobby" | "pro" | "business" | "enterprise";

export type PricingPlanEntry = {
  id: PricingPlanId;
  /** When true, tier is omitted from pricing UIs (not greyed out) and cannot be purchased. */
  disabled: boolean;
  rank: number;
};

/** Returned on blocked checkout attempts (Stripe session, Paddle transaction). */
export const PRICING_PLAN_UNAVAILABLE_CODE = "plan_not_available" as const;

const PRICING_PLAN_REGISTRY: readonly PricingPlanEntry[] = [
  { id: "hobby", disabled: false, rank: 0 },
  { id: "pro", disabled: false, rank: 1 },
  { id: "business", disabled: false, rank: 2 },
  { id: "enterprise", disabled: true, rank: 3 }, // Enterprise plan is disabled by default
] as const;

/** Immutable registry (same reference - treat as read-only). */
export const listOfPricingPlans: readonly PricingPlanEntry[] =
  PRICING_PLAN_REGISTRY;

export function getPricingPlanEntry(
  planId: string,
): PricingPlanEntry | undefined {
  return PRICING_PLAN_REGISTRY.find((p) => p.id === planId);
}

/** True when the tier exists and is enabled for listing and new purchases. */
export function isPricingPlanAvailable(planId: string): boolean {
  const entry = getPricingPlanEntry(planId);
  return entry != null && !entry.disabled;
}

export function getAvailablePricingPlansDetails(): {
  numberOfPlans: number;
  availablePlans: PricingPlanEntry[];
  availablePlanIds: PricingPlanId[];
} {
  const availablePlans = PRICING_PLAN_REGISTRY.filter((p) => !p.disabled).map(
    (p) => ({ ...p }),
  );
  availablePlans.sort((a, b) => a.rank - b.rank);
  return {
    numberOfPlans: availablePlans.length,
    availablePlans,
    availablePlanIds: availablePlans.map((p) => p.id),
  };
}
