/**
 * Gating for pricing UI: which plan + billing toggle combinations are clickable
 * vs disabled, given the user's current subscription.
 *
 * Cross-tier downgrades (paid user, tier rank below current) use registry `rank`
 * via `planTierRank` so ordering matches `centralizedPricingPlans`.
 * - Paid user on **monthly** billing: lower tiers are disabled only while the UI
 *   shows **monthly** pricing (`uiIsYearly === false`).
 * - Paid user on **yearly** billing: lower tiers are disabled for **both**
 *   monthly and yearly UI modes.
 *
 * Same tier: billing upgrade/downgrade rules stay in the switch below.
 *
 * hobby / guest: no paid-tier downgrade gating (conversion funnel).
 */

import { getPricingPlanEntry } from "@/app/lib/centralizedPricingPlans";

export type PlanKey = "hobby" | "pro" | "business" | "enterprise";

/** Used for downgrade checks (hobby < pro < business < enterprise). */
export const PLAN_TIER_RANK: Record<PlanKey, number> = {
  hobby: 0,
  pro: 1,
  business: 2,
  enterprise: 3,
};
export type BillingCycle = "monthly" | "yearly";

/** Internal slot for rule matching */
export type SubscriptionSlot =
  | "hobby"
  | "pro_m"
  | "pro_y"
  | "business_m"
  | "business_y"
  | "enterprise_m"
  | "enterprise_y";

export type GuestOrSlot = "guest" | SubscriptionSlot;

export function getCandidateSlot(
  plan: PlanKey,
  uiIsYearly: boolean,
): SubscriptionSlot {
  if (plan === "hobby") return "hobby";
  if (plan === "pro") return uiIsYearly ? "pro_y" : "pro_m";
  if (plan === "business") return uiIsYearly ? "business_y" : "business_m";
  return uiIsYearly ? "enterprise_y" : "enterprise_m";
}

/** Top-level plan for the user's subscription slot (ignores monthly vs yearly). */
export function userPlanFromSubscriptionSlot(
  slot: GuestOrSlot,
): PlanKey | null {
  if (slot === "guest") return null;
  if (slot === "hobby") return "hobby";
  if (slot === "pro_m" || slot === "pro_y") return "pro";
  if (slot === "business_m" || slot === "business_y") return "business";
  if (slot === "enterprise_m" || slot === "enterprise_y") return "enterprise";
  return null;
}

/** Tier order from `centralizedPricingPlans` registry `rank` (fallback: PLAN_TIER_RANK). */
export function planTierRank(plan: PlanKey): number {
  const entry = getPricingPlanEntry(plan);
  if (entry != null) return entry.rank;
  return PLAN_TIER_RANK[plan];
}

/** Logged-in paid tier (not guest, not hobby free tier). */
function isPaidSubscriberSlot(slot: GuestOrSlot): boolean {
  return (
    slot === "pro_m" ||
    slot === "pro_y" ||
    slot === "business_m" ||
    slot === "business_y" ||
    slot === "enterprise_m" ||
    slot === "enterprise_y"
  );
}

/** True when the user's slot represents an annual paid subscription. */
export function subscriptionSlotUsesYearlyBilling(
  slot: GuestOrSlot,
): boolean {
  return (
    slot === "pro_y" ||
    slot === "business_y" ||
    slot === "enterprise_y"
  );
}

/**
 * Paid subscriber: block downgrade paths by registry tier rank + billing.
 * - Hobby is always blocked for paid users (downgrade to free).
 * - Lower paid tiers: disable **monthly** UI only if the user is on monthly;
 *   disable **both** monthly and yearly UI if the user is on yearly.
 */
function isPaidUserDowngradeTierDisabled(
  slot: GuestOrSlot,
  plan: PlanKey,
  uiIsYearly: boolean,
): boolean {
  if (!isPaidSubscriberSlot(slot)) return false;

  const userPlan = userPlanFromSubscriptionSlot(slot);
  if (!userPlan || userPlan === "hobby") return false;

  if (plan === "hobby") return true;

  if (planTierRank(plan) >= planTierRank(userPlan)) return false;

  if (subscriptionSlotUsesYearlyBilling(slot)) return true;

  return !uiIsYearly;
}

export function getUserSubscriptionSlot(
  isLoggedIn: boolean,
  userPackage: PlanKey | null | undefined,
  billingType: BillingCycle | null | undefined,
): GuestOrSlot {
  if (!isLoggedIn) return "guest";
  // Until package is known, do not apply gating (same as legacy rank 0).
  if (userPackage == null) return "guest";
  const pkg = userPackage;
  if (pkg === "hobby") return "hobby";
  const cycle: BillingCycle = billingType === "yearly" ? "yearly" : "monthly";
  if (pkg === "pro") return cycle === "yearly" ? "pro_y" : "pro_m";
  if (pkg === "business") return cycle === "yearly" ? "business_y" : "business_m";
  return cycle === "yearly" ? "enterprise_y" : "enterprise_m";
}

/** True when this card + monthly/yearly toggle is exactly the user's subscription. */
export function isPricingCandidateCurrent(
  slot: GuestOrSlot,
  plan: PlanKey,
  uiIsYearly: boolean,
): boolean {
  if (slot === "guest") return false;
  if (plan === "hobby") return slot === "hobby";
  return slot === getCandidateSlot(plan, uiIsYearly);
}

/**
 * Disabled = greyed out, not clickable. Current plan is never disabled.
 * Guest and hobby subscribers: no tier locking (can explore paid tiers).
 */
export function isPricingCandidateDisabled(
  slot: GuestOrSlot,
  plan: PlanKey,
  uiIsYearly: boolean,
): boolean {
  if (isPricingCandidateCurrent(slot, plan, uiIsYearly)) return false;
  if (slot === "guest" || slot === "hobby") return false;

  if (isPaidUserDowngradeTierDisabled(slot, plan, uiIsYearly)) return true;

  switch (slot) {
    case "pro_m":
      return false;
    case "pro_y":
      return plan === "pro" && !uiIsYearly;
    case "business_m":
      return plan === "pro" && !uiIsYearly;
    case "business_y":
      return plan !== "enterprise";
    case "enterprise_m":
      return false;
    case "enterprise_y":
      return true;
    default:
      return false;
  }
}
