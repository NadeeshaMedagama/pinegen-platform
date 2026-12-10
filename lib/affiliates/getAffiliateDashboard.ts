import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { format, subMonths } from "date-fns";
import type {
  AffiliateDashboardData,
  AffiliateReferralActivity,
  AffiliateStatus,
  MonthlyEarningPoint,
  PaymentRequestItem,
} from "./types";
import { ensureReferralCodeForEmail } from "@/lib/referral/ensureReferralCodeDoc";
import { getAuthPublicOrigin } from "@/lib/publicSiteUrl";

function mapDbStatusToAffiliateStatus(status: string): AffiliateStatus {
  switch (status) {
    case "rewarded":
    case "verified":
      return "active";
    case "signed_up":
    case "clicked":
      return "pending";
    case "rejected":
    case "fraud":
    default:
      return "churned";
  }
}

export function getPlanPricing(
  planName?: string,
  commissionRatePercent = 30,
): { plan: string; price: number; commission: number } {
  const p = (planName || "").toLowerCase().trim();
  if (!p || p === "free" || p === "hobby" || p === "none" || p === "signed_up" || p === "trial") {
    return { plan: "Free", price: 0, commission: 0 };
  }

  const isAnnual = p.includes("annual") || p.includes("yearly");
  let plan = isAnnual ? "Pro Annual" : "Pro Monthly";
  let price = isAnnual ? 183.0 : 19.0;

  if (p.includes("enterprise")) {
    plan = isAnnual ? "Enterprise Annual" : "Enterprise Monthly";
    price = isAnnual ? 2870.0 : 299.0;
  } else if (p.includes("team") || p.includes("business")) {
    plan = isAnnual ? "Business Annual" : "Business Monthly";
    price = isAnnual ? 864.0 : 90.0;
  }

  const rate = typeof commissionRatePercent === "number" && commissionRatePercent > 0 ? commissionRatePercent : 30;
  const commission = Number(((price * rate) / 100).toFixed(2));

  return { plan, price, commission };
}

export async function getAffiliateDashboardData(
  db: Db,
  userId: ObjectId,
): Promise<AffiliateDashboardData> {
  const customer = await db.collection("customers").findOne(
    { _id: userId },
    {
      projection: {
        email: 1,
        profileName: 1,
        createdAt: 1,
        referralCode: 1,
        referral: 1,
        package: 1,
      },
    },
  );

  const email = (customer?.email || "").toLowerCase().trim();
  const rawName = (customer?.profileName || "").trim();
  const partnerName =
    rawName ||
    (email ? email.split("@")[0].replace(/[._-]/g, " ") : "Partner");
  const avatarInitial = (partnerName.charAt(0) || "P").toUpperCase();

  const joinedDate = customer?.createdAt
    ? `Joined ${format(new Date(customer.createdAt), "MMM yyyy")}`
    : `Joined ${format(new Date(), "MMM yyyy")}`;


  const partnerDashboard = await db.collection("partnership_dashboard").findOne({
    $or: [{ userId }, { email }],
  });

  const rawCreditCode = (customer?.referralCode || customer?.referral?.code || "").trim().toUpperCase();


  let affiliateCode =
    partnerDashboard?.affiliateCode ||
    customer?.affiliateCode ||
    partnerDashboard?.referralCode;

  const isSameAsEarnCredit =
    Boolean(rawCreditCode) &&
    Boolean(affiliateCode) &&
    String(affiliateCode).trim().toUpperCase() === rawCreditCode;


  if (!affiliateCode || isSameAsEarnCredit || String(affiliateCode).toUpperCase().startsWith("PT-")) {
    const rawString = (rawName || (email ? email.split("@")[0] : "partner")).trim();
    const firstName = rawString.split(/\s+/)[0] || "partner";
    const baseSlug = firstName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .replace(/\d+$/, "")
      .slice(0, 8);
    const cleanBase = baseSlug.length >= 2 ? baseSlug : "partner";

    const numMatch = String(affiliateCode || "").match(/\d{3}$/);
    const suffixNum = numMatch ? numMatch[0] : String(Math.floor(100 + Math.random() * 900));
    affiliateCode = `${cleanBase}${suffixNum}`;

    try {
      await db.collection("partnership_dashboard").updateOne(
        { email },
        {
          $set: {
            referralCode: affiliateCode,
            affiliateCode,
          },
        },
        { upsert: true },
      );
    } catch {

    }
  }

  const cleanCode = String(affiliateCode).toLowerCase();
  const origin = getAuthPublicOrigin().replace(/\/$/, "");
  const fullUrl = `${origin}/p/${cleanCode}`;
  const shortDomain = origin.replace(/^https?:\/\/(www\.)?/, "");
  const shortUrl = `${shortDomain}/p/${cleanCode}`;


  const referrals: any[] = [];
  const seenEmails = new Set<string>();

  const referredUsersDocs = await db
    .collection("referred_users")
    .find({
      $or: [
        ...(partnerDashboard?._id ? [{ partnerId: partnerDashboard._id }] : []),
        ...(email ? [{ partnerEmail: email }] : []),
        ...(affiliateCode ? [{ affiliateCode: String(affiliateCode).toUpperCase() }, { affiliateCode: String(affiliateCode).toLowerCase() }] : []),
      ],
    })
    .sort({ signedUpAt: -1 })
    .toArray();

  const allReferredDocs = [
    ...referredUsersDocs,
    ...(Array.isArray(partnerDashboard?.referredUsers) ? partnerDashboard.referredUsers : []),
  ];

  for (const pUser of allReferredDocs) {
    const pEmail = (pUser.email || "").toLowerCase().trim();
    if (!pEmail || seenEmails.has(pEmail)) continue;
    seenEmails.add(pEmail);

    const isConverted = pUser.status === "active_subscriber" || pUser.status === "converted";
    const isChurned = pUser.status === "churned" || pUser.status === "refunded";
    referrals.push({
      _id: pUser._id || new ObjectId(),
      referralId: new ObjectId(),
      referredUserId: pUser.userId || new ObjectId(),
      referredEmail: pEmail,
      status: isConverted ? "rewarded" : isChurned ? "rejected" : "signed_up",
      signedUpAt: pUser.signedUpAt ? new Date(pUser.signedUpAt) : new Date(),
      signupPlan: pUser.plan || "Free",
      rewardCredits: pUser.commissionEarnedUsd || pUser.commissionEarned || 0,
      fraudFlags: [],
    } as any);
  }



  const displayPartnerName =
    partnerDashboard?.partnerName ||
    partnerDashboard?.name ||
    partnerName;
  const displayRole = partnerDashboard?.role || "Influencer Partner";
  const displayStatus = partnerDashboard?.status || "Active Partner";
  const commissionRatePercent = partnerDashboard?.commissionRate ?? 30;
  const commissionRateStr =
    typeof commissionRatePercent === "number"
      ? `${commissionRatePercent}% recurring`
      : String(commissionRatePercent);
  const displayPayoutMethod = partnerDashboard?.payoutMethod || "PayPal";

  const totalClicks = partnerDashboard?.totalClicks ?? 0;
  const conversions =
    partnerDashboard?.conversions ??
    referrals.filter((r) => r.status === "rewarded").length;
  const clickToSignupRate =
    totalClicks > 0
      ? Number(((conversions / totalClicks) * 100).toFixed(1))
      : 0;

  const hasRealActivity = referrals.length > 0 || (partnerDashboard && typeof partnerDashboard.totalEarnings === "number");

  if (!hasRealActivity) {

    try {
      await db.collection("partnership_dashboard").updateOne(
        { email },
        {
          $setOnInsert: {
            userId,
            email,
            partnerName: displayPartnerName,
            status: displayStatus,
            role: displayRole,
            commissionRate: commissionRatePercent,
            payoutMethod: displayPayoutMethod,
            totalEarnings: 0,
            pendingCommission: 0,
            createdAt: customer?.createdAt || new Date(),
          },
          $set: {
            lastActiveAt: new Date(),
            referralCode: cleanCode,
            referralUrl: fullUrl,
          },
        },
        { upsert: true },
      );
    } catch {

    }

    return getEmptyAffiliateData({
      name: displayPartnerName,
      email,
      avatarInitial,
      joinedDate,
      code: cleanCode,
      fullUrl,
      shortUrl,
      role: displayRole,
      status: displayStatus,
      commissionRate: commissionRateStr,
      payoutMethod: displayPayoutMethod,
    });
  }

  const now = new Date();
  const monthsMap = new Map<string, number>();
  const monthNames: { key: string; month: string; isCurrent: boolean }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i);
    const key = format(d, "yyyy-MM");
    const mName = format(d, "MMM");
    monthNames.push({ key, month: mName, isCurrent: i === 0 });
    monthsMap.set(key, 0);
  }

  let totalEarnings = 0;
  let pendingCommission = 0;
  let activeReferralsCount = 0;

  const activities: AffiliateReferralActivity[] = [];

  for (const ref of referrals) {
    const isConverted = ref.status === "rewarded";
    const status = mapDbStatusToAffiliateStatus(ref.status);
    const dateVal = ref.signedUpAt || ref.clickedAt;
    const dateStr = dateVal
      ? format(new Date(dateVal), "MMM d, yyyy")
      : "Recent";

    let plan = "Free";
    let commission = 0;

    if (isConverted) {
      const pricing = getPlanPricing(ref.signupPlan || "pro");
      plan = pricing.plan;
      commission = ref.rewardCredits > 0 ? ref.rewardCredits : pricing.commission;
      totalEarnings += commission;
      activeReferralsCount += 1;
      if (dateVal) {
        const mKey = format(new Date(dateVal), "yyyy-MM");
        if (monthsMap.has(mKey)) {
          monthsMap.set(mKey, (monthsMap.get(mKey) || 0) + commission);
        }
      }
    } else {
      plan = ref.signupPlan && !ref.signupPlan.toLowerCase().includes("pro") ? ref.signupPlan : "Free";
      commission = 0;
    }

    activities.push({
      id: String((ref as any)._id || (ref as any).referralId || ref.referredUserId || Math.random()),
      email: String(ref.referredEmail || "Partner Referral"),
      plan,
      status,
      date: dateStr,
      commission,
    });
  }

  const earningsOverview: MonthlyEarningPoint[] = monthNames.map((m) => ({
    month: m.month,
    amount: Math.round(monthsMap.get(m.key) || 0),
    isCurrent: m.isCurrent,
  }));

  // 3. Fetch payment requests from payment_requests collection
  let paymentRequests: PaymentRequestItem[] = [];
  let sumActiveRequests = 0;
  try {
    const pReqs = await db
      .collection("payment_requests")
      .find({
        $or: [{ userId }, { email }],
      })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    paymentRequests = pReqs.map((doc) => ({
      id: String(doc._id),
      amount: Number(doc.amount || 0),
      currency: String(doc.currency || "USD"),
      payoutMethod: String(doc.payoutMethod || "Bank Transfer"),
      payoutAddress: String(doc.payoutAddress || ""),
      payoutDetails: doc.payoutDetails || undefined,
      status: (doc.status as any) || "pending",
      date: doc.createdAt ? format(new Date(doc.createdAt), "MMM d, yyyy") : "Recent",
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    }));

    sumActiveRequests = paymentRequests
      .filter((doc) =>
        ["pending", "approved", "paid", "processing"].includes(doc.status),
      )
      .reduce((sum, doc) => sum + Number(doc.amount || 0), 0);
  } catch {
    // Non-blocking
  }

  const effectiveTotalEarnings = totalEarnings;
  const effectivePendingCommission = pendingCommission;

  const totalRequestedWithdrawals = Math.max(
    Number(partnerDashboard?.totalRequestedWithdrawals ?? 0),
    sumActiveRequests,
  );
  const availableBalance = Math.max(
    0,
    effectiveTotalEarnings - totalRequestedWithdrawals,
  );

  const nextPayoutAmount = availableBalance;
  const readyToWithdraw = nextPayoutAmount >= 50;
  const progressPercentage = Math.min(
    100,
    Math.round((nextPayoutAmount / 50) * 100),
  );

  // Sync active partner stats into partnership_dashboard collection
  try {
    await db.collection("partnership_dashboard").updateOne(
      { email },
      {
        $setOnInsert: {
          userId,
          email,
          createdAt: customer?.createdAt || new Date(),
        },
        $set: {
          partnerName: displayPartnerName,
          role: displayRole,
          status: displayStatus,
          commissionRate: commissionRatePercent,
          payoutMethod: displayPayoutMethod,
          totalEarnings: effectiveTotalEarnings,
          pendingCommission: effectivePendingCommission,
          activeReferrals: activeReferralsCount,
          totalClicks,
          conversions,
          referralCode: cleanCode,
          referralUrl: fullUrl,
          lastActiveAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );
  } catch {
    // Non-blocking sync
  }

  return {
    partner: {
      name: displayPartnerName,
      email,
      role: displayRole,
      status: displayStatus,
      joinedDate,
      avatarInitial,
    },
    metrics: {
      totalEarnings: effectiveTotalEarnings,
      totalEarningsTrend: "",
      pendingCommission: effectivePendingCommission,
      pendingNote: "30-day clear",
      activeReferrals: activeReferralsCount,
      activeReferralsTrend: "",
      clickToSignupRate,
      rateNote: "last 30 days",
    },
    nextPayout: {
      amount: nextPayoutAmount,
      scheduledDate: format(new Date(now.getFullYear(), now.getMonth() + 1, 15), "MMM d, yyyy"),
      minPayout: 50,
      progressPercentage,
      readyToWithdraw,
      payoutMethod: displayPayoutMethod,
      commissionRate: commissionRateStr,
      duration: "First 6 months",
    },
    affiliateLink: {
      code: cleanCode,
      fullUrl,
      shortUrl,
      totalClicks,
      conversions,
      conversionRate: clickToSignupRate,
    },
    earningsOverview,
    recentActivity: activities,
    paymentRequests,
    isEmptyState: false,
  };
}

export function getEmptyAffiliateData(params: {
  name: string;
  email: string;
  avatarInitial: string;
  joinedDate: string;
  code: string;
  fullUrl: string;
  shortUrl: string;
  role?: string;
  status?: string;
  commissionRate?: string;
  payoutMethod?: string;
}): AffiliateDashboardData {
  const now = new Date();
  const months: MonthlyEarningPoint[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = subMonths(now, i);
    months.push({
      month: format(d, "MMM"),
      amount: 0,
      isCurrent: i === 0,
    });
  }

  return {
    partner: {
      name: params.name || "Partner",
      email: params.email || "partner@example.com",
      role: params.role || "Influencer Partner",
      status: params.status || "Active Partner",
      joinedDate: params.joinedDate || `Joined ${format(now, "MMM yyyy")}`,
      avatarInitial: params.avatarInitial || "P",
    },
    metrics: {
      totalEarnings: 0,
      totalEarningsTrend: "",
      pendingCommission: 0,
      pendingNote: "30-day clear",
      activeReferrals: 0,
      activeReferralsTrend: "",
      clickToSignupRate: 0,
      rateNote: "last 30 days",
    },
    nextPayout: {
      amount: 0,
      scheduledDate: format(new Date(now.getFullYear(), now.getMonth() + 1, 15), "MMM d, yyyy"),
      minPayout: 50,
      progressPercentage: 0,
      readyToWithdraw: false,
      payoutMethod: params.payoutMethod || "PayPal",
      commissionRate: params.commissionRate || "30% recurring",
      duration: "First 6 months",
    },
    affiliateLink: {
      code: params.code,
      fullUrl: params.fullUrl,
      shortUrl: params.shortUrl,
      totalClicks: 0,
      conversions: 0,
      conversionRate: 0,
    },
    earningsOverview: months,
    recentActivity: [],
    paymentRequests: [],
    isEmptyState: true,
  };
}
