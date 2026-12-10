import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { getCustomerReferralStats } from "@/lib/referral/consolidated/customerReferral";
import { listFlatReferralsForReferrer } from "@/lib/referral/consolidated/referrerBundleStorage";

export interface ReferralDashboardStats {
  totalCredits: number;
  availableCredits: number;
  pendingCredits: number;
  detailStats: {
    linkClicks: number;
    signups: number;
    verifiedUsers: number;
    proReferrals: number;
    businessReferrals: number;
    creditsEarned: number;
  };
}

export async function getReferralDashboardStats(
  db: Db,
  userId: ObjectId,
): Promise<ReferralDashboardStats> {
  const stats = await getCustomerReferralStats(db, userId);

  const detailStats = {
    linkClicks: stats.totalClicks,
    signups: stats.totalSignups,
    verifiedUsers: stats.verifiedUsers,
    proReferrals: stats.proReferrals,
    businessReferrals: stats.businessReferrals,
    creditsEarned: stats.totalCreditsEarned,
  };

  // Dynamically calculate pending credits from the database to ensure accuracy 
  // even if rows were manually altered or cached stats are stale.
  const customer = await db.collection("customers").findOne({ _id: userId }, { projection: { package: 1, email: 1 } });
  const { total: pendingSignups } = await listFlatReferralsForReferrer(
    db,
    customer?.email ? String(customer.email) : "",
    userId,
    { skip: 0, limit: 1, statuses: ["signed_up"] }
  );

  const { getReferralPlanKey, getSignupRewardCredits } = await import("@/lib/referral/referralRewards");
  const planKey = getReferralPlanKey(customer?.package as string | undefined);
  const displayPendingCredits = pendingSignups * getSignupRewardCredits(planKey as any);

  return {
    totalCredits: stats.totalCreditsEarned + displayPendingCredits,
    availableCredits: stats.availableCredits,
    pendingCredits: displayPendingCredits,
    detailStats,
  };
}
