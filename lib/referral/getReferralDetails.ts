import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import { getReferralDashboardStats } from "@/lib/referral/getReferralDashboard";
import {
  getReferralUsersPage,
  type ReferralUserRow,
} from "@/lib/referral/getReferralUsersPage";
import { ensureReferralCodeForEmail } from "@/lib/referral/ensureReferralCodeDoc";
import { REFERRAL_USERS_PAGE_SIZE } from "@/lib/referral/constants";

export { REFERRAL_USERS_PAGE_SIZE };

export interface ReferralDetailStats {
  linkClicks: number;
  signups: number;
  verifiedUsers: number;
  proReferrals: number;
  businessReferrals: number;
  creditsEarned: number;
}

export type { ReferralUserRow };

export async function getReferralUsersList(
  db: Db,
  referrerId: ObjectId,
  page = 1,
  pageSize = REFERRAL_USERS_PAGE_SIZE,
  referrerEmailHint?: string,
): Promise<{ users: ReferralUserRow[]; totalUsers: number }> {
  const { users, total } = await getReferralUsersPage(
    db,
    referrerId,
    page,
    pageSize,
    referrerEmailHint,
  );
  return { users, totalUsers: total };
}

export async function getReferralDetails(
  email: string,
  _referralCode?: string,
  _creditsEarnedFallback = 0,
  page = 1,
): Promise<{
  detailStats: ReferralDetailStats;
  users: ReferralUserRow[];
  totalUsers: number;
}> {
  const { db } = await connectToDatabase();
  const normalizedEmail = email.toLowerCase().trim();
  const customer = await db.collection("customers").findOne(
    { email: normalizedEmail },
    { projection: { _id: 1 } },
  );
  if (!customer?._id) {
    return {
      detailStats: {
        linkClicks: 0,
        signups: 0,
        verifiedUsers: 0,
        proReferrals: 0,
        businessReferrals: 0,
        creditsEarned: 0,
      },
      users: [],
      totalUsers: 0,
    };
  }

  await ensureReferralCodeForEmail(normalizedEmail);
  const dashboard = await getReferralDashboardStats(db, customer._id);
  const { users, totalUsers } = await getReferralUsersList(
    db,
    customer._id,
    page,
  );

  return {
    detailStats: dashboard.detailStats,
    users,
    totalUsers,
  };
}
