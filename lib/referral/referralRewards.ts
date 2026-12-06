import type { PlanKey } from "@/lib/referral/collections";

const PACKAGE_LABELS: Record<PlanKey, string> = {
  hobby: "Free",
  pro: "Pro",
  business: "Business",
};

/** Signup reward matrix: referrer plan × referred free signup */
const SIGNUP_REWARD_MATRIX: Record<PlanKey, number> = {
  hobby: 5,
  pro: 15,
  business: 30,
};

/** Upgrade reward matrix: referrer plan × referred paid plan */
const UPGRADE_REWARD_MATRIX: Record<PlanKey, Record<"pro" | "business", number>> = {
  hobby: { pro: 5, business: 5 },
  pro: { pro: 15, business: 15 },
  business: { pro: 30, business: 30 },
};

export function normalizePlanKey(packageType?: string | null): PlanKey {
  const key = (packageType || "hobby").toLowerCase();
  if (key === "pro" || key === "business") return key;
  return "hobby";
}

export function formatReferralPlan(packageType?: string | null): string {
  return PACKAGE_LABELS[normalizePlanKey(packageType)];
}

export function getReferralPlanKey(packageType?: string | null): string {
  return normalizePlanKey(packageType);
}

export function getSignupRewardCredits(referrerPlan: PlanKey): number {
  return SIGNUP_REWARD_MATRIX[referrerPlan] ?? 5;
}

export function getUpgradeRewardCredits(
  referrerPlan: PlanKey,
  referredPlan: PlanKey,
): number {
  if (referredPlan === "hobby") return 0;
  return UPGRADE_REWARD_MATRIX[referrerPlan]?.[referredPlan] ?? 0;
}

export type ReferralUserStatus = "Paid" | "Pending" | "Rejected";

export function mapReferralStatusToUi(
  status: string,
  hasAppliedReward: boolean,
): ReferralUserStatus {
  if (status === "rejected" || status === "fraud") return "Rejected";
  if (status === "rewarded" || hasAppliedReward) return "Paid";
  return "Pending";
}

/** @deprecated Use getSignupRewardCredits / ledger totals instead */
export function getReferralRewardCredits(packageType?: string | null): number {
  return getSignupRewardCredits(normalizePlanKey(packageType));
}

export function resolveReferralUserStatus(user: {
  isVerified?: boolean;
  referralRewardStatus?: string;
  referralRewardCredits?: number;
}): ReferralUserStatus {
  if (user.referralRewardStatus === "paid") return "Paid";
  if (Number(user.referralRewardCredits) > 0) return "Paid";
  if (user.isVerified) return "Paid";
  return "Pending";
}
