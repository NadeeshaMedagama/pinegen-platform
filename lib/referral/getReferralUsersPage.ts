import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { listFlatReferralsForReferrer } from "@/lib/referral/consolidated/referrerBundleStorage";
import { sumAppliedRewards } from "@/lib/referral/consolidated/referralQueries";
import { normalizeReferralEmail } from "@/lib/referral/consolidated/types";
import {
  formatReferralPlan,
  getReferralPlanKey,
  mapReferralStatusToUi,
  type ReferralUserStatus,
  normalizePlanKey,
  getSignupRewardCredits,
} from "@/lib/referral/referralRewards";

export interface ReferralUserRow {
  id: string;
  email: string;
  plan: string;
  planKey: string;
  status: ReferralUserStatus;
  rewardCredits: number;
}

const LIST_STATUSES = [
  "signed_up",
  "verified",
  "rewarded",
  "fraud",
  "rejected",
] as const;

export async function getReferralUsersPage(
  db: Db,
  referrerId: ObjectId,
  page = 1,
  pageSize = 20,
  referrerEmailHint?: string,
): Promise<{ users: ReferralUserRow[]; total: number }> {
  const skip = Math.max(0, (page - 1) * pageSize);

  const referrer = await db
    .collection("customers")
    .findOne({ _id: referrerId }, { projection: { email: 1, package: 1 } });

  const referrerEmail = referrerEmailHint
    ? normalizeReferralEmail(referrerEmailHint)
    : referrer?.email
      ? normalizeReferralEmail(String(referrer.email))
      : "";

  const referrerPlan = normalizePlanKey(referrer?.package as string | undefined);

  const { entries: referrals, total } = await listFlatReferralsForReferrer(
    db,
    referrerEmail,
    referrerId,
    {
      skip,
      limit: pageSize,
      statuses: [...LIST_STATUSES],
    },
  );

  const referredEmails = referrals
    .map((r) => r.referredEmail)
    .filter(Boolean) as string[];

  const referredIds = referrals
    .map((r) => r.referredUserId)
    .filter(Boolean) as ObjectId[];

  const customersByEmail = new Map<
    string,
    { package?: string; isVerified?: boolean }
  >();
  const customersById = new Map<string, { email?: string; package?: string }>();

  if (referredEmails.length) {
    const byEmail = await db
      .collection("customers")
      .find({ email: { $in: referredEmails } })
      .project({ email: 1, package: 1, isVerified: 1 })
      .toArray();
    for (const c of byEmail) {
      customersByEmail.set(normalizeReferralEmail(String(c.email)), c);
    }
  }

  if (referredIds.length) {
    const byId = await db
      .collection("customers")
      .find({ _id: { $in: referredIds } })
      .project({ email: 1, package: 1, isVerified: 1 })
      .toArray();
    for (const c of byId) {
      customersById.set(String(c._id), c);
    }
  }

  const users: ReferralUserRow[] = referrals.map((referral) => {
    const emailFromDoc = referral.referredEmail
      ? normalizeReferralEmail(String(referral.referredEmail))
      : "";
    const customerByEmail = emailFromDoc
      ? customersByEmail.get(emailFromDoc)
      : null;
    const customerById = referral.referredUserId
      ? customersById.get(String(referral.referredUserId))
      : null;

    const displayEmail =
      emailFromDoc || (customerById?.email ? String(customerById.email) : "-");

    const planKey = getReferralPlanKey(
      (customerByEmail?.package as string) ||
        (customerById?.package as string) ||
        referral.signupPlan ||
        "hobby",
    );

    let rewardCredits = sumAppliedRewards(referral);

    const status = mapReferralStatusToUi(referral.status, rewardCredits > 0);

    if (status === "Pending" && rewardCredits === 0) {
      rewardCredits = getSignupRewardCredits(referrerPlan);
    }

    return {
      id: String(referral._id),
      email: displayEmail,
      plan: formatReferralPlan(planKey),
      planKey,
      status,
      rewardCredits,
    };
  });

  return { users, total };
}
