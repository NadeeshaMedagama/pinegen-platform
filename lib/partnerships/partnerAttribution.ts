import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { serverLogger } from "@/lib/serverLogger";
import { readRefCodeForSignupAttribution } from "@/lib/referral/deviceIdentity";
import type { NextRequest } from "next/server";

export interface IReferredPartnerUser {
  email: string;
  userId?: ObjectId | string | null;
  partnerId?: ObjectId | string;
  partnerEmail?: string;
  affiliateCode: string;
  referralCode: string;
  status: "signed_up" | "active_subscriber" | "converted" | "churned" | "refunded";
  plan: string;
  billingCycle: "monthly" | "annual" | "none";
  totalSpentUsd: number;
  commissionEarnedUsd: number;
  commissionEarned?: number;
  lastCommissionAmountUsd: number;
  signedUpAt: Date;
  convertedAt: Date | null;
  lastPaymentAt: Date | null;
  signupCountry: string;
}

export interface RecordPartnerSignupInput {
  email: string;
  refCode?: string | null;
  country?: string | null;
  userId?: ObjectId | string | null;
}

export interface RecordPartnerConversionInput {
  customerEmail: string;
  planName: string;
  amountUsd?: number;
  billingCycle?: "monthly" | "annual";
  eventId?: string;
}

export const REFERRED_USERS_COLLECTION = "referred_users";
export const PARTNERSHIP_COLLECTION = "partnership_dashboard";
export const PARTNER_CONVERSION_EVENTS_COLLECTION = "partner_conversion_events";


export async function ensurePartnershipDashboardIndexes(db: Db): Promise<void> {
  try {

    await db.collection(PARTNERSHIP_COLLECTION).createIndex(
      { email: 1 },
      { background: true },
    );
    await db.collection(PARTNERSHIP_COLLECTION).createIndex(
      { affiliateCode: 1 },
      { background: true, sparse: true },
    );
    await db.collection(PARTNERSHIP_COLLECTION).createIndex(
      { referralCode: 1 },
      { background: true, sparse: true },
    );


    await db.collection(REFERRED_USERS_COLLECTION).createIndex(
      { email: 1 },
      { unique: true, background: true },
    );
    await db.collection(REFERRED_USERS_COLLECTION).createIndex(
      { partnerId: 1, signedUpAt: -1 },
      { background: true },
    );
    await db.collection(REFERRED_USERS_COLLECTION).createIndex(
      { partnerEmail: 1, signedUpAt: -1 },
      { background: true },
    );
    await db.collection(REFERRED_USERS_COLLECTION).createIndex(
      { affiliateCode: 1 },
      { background: true, sparse: true },
    );


    await db.collection(PARTNER_CONVERSION_EVENTS_COLLECTION).createIndex(
      { eventId: 1 },
      { unique: true, background: true },
    );
    await db.collection(PARTNER_CONVERSION_EVENTS_COLLECTION).createIndex(
      { customerEmail: 1, createdAt: -1 },
      { background: true },
    );
  } catch (err) {

  }
}


export async function trackPartnerLinkClick(
  db: Db,
  rawCode: string,
): Promise<{ tracked: boolean; code: string; partnerId?: string }> {
  try {
    const cleanCode = (rawCode || "").trim();
    if (!cleanCode) return { tracked: false, code: "" };

    const upperCode = cleanCode.toUpperCase();
    const lowerCode = cleanCode.toLowerCase();
    const codeCandidates = Array.from(new Set([upperCode, lowerCode, cleanCode]));

    const now = new Date();
    const result = await db.collection(PARTNERSHIP_COLLECTION).findOneAndUpdate(
      {
        $or: [
          { affiliateCode: { $in: codeCandidates } },
          { referralCode: { $in: codeCandidates } },
          { code: { $in: codeCandidates } },
          { slug: { $in: codeCandidates } },
        ],
      },
      {
        $inc: { totalClicks: 1 },
        $set: { lastActiveAt: now, updatedAt: now },
      },
      { returnDocument: "after" },
    );

    if (result) {
      await serverLogger.info("Partnership: Referral link click tracked", {
        partnerId: result._id?.toString(),
        code: upperCode,
      });
      return {
        tracked: true,
        code: upperCode,
        partnerId: result._id?.toString(),
      };
    }

    return { tracked: false, code: upperCode };
  } catch (error) {
    return { tracked: false, code: (rawCode || "").trim().toUpperCase() };
  }
}


export async function recordPartnerUserSignup(
  db: Db,
  input: RecordPartnerSignupInput,
): Promise<{ recorded: boolean; isPartnerCode: boolean; partnerId?: string; reason?: string }> {
  try {
    const rawEmail = (input.email || "").trim().toLowerCase();
    const rawRefCode = (input.refCode || "").trim();

    if (!rawEmail) {
      return { recorded: false, isPartnerCode: false, reason: "missing_email" };
    }

    if (!rawRefCode) {
      return { recorded: false, isPartnerCode: false, reason: "missing_ref_code" };
    }

    const cleanCode = rawRefCode.toUpperCase();
    const cleanLowerCode = rawRefCode.toLowerCase();
    const codeCandidates = Array.from(new Set([cleanCode, cleanLowerCode, rawRefCode]));


    const partner = await db.collection(PARTNERSHIP_COLLECTION).findOne({
      $or: [
        { affiliateCode: { $in: codeCandidates } },
        { referralCode: { $in: codeCandidates } },
        { code: { $in: codeCandidates } },
        { slug: { $in: codeCandidates } },
      ],
    });

    if (!partner) {
      return { recorded: false, isPartnerCode: false, reason: "partner_not_found" };
    }


    const partnerEmail = (partner.email || "").trim().toLowerCase();
    if (partnerEmail === rawEmail) {
      return { recorded: false, isPartnerCode: true, reason: "self_referral_blocked" };
    }


    const existingLegacy = Array.isArray(partner.referredUsers)
      ? partner.referredUsers.some((u: any) => (u.email || "").trim().toLowerCase() === rawEmail)
      : false;

    if (existingLegacy) {
      return {
        recorded: true,
        isPartnerCode: true,
        partnerId: partner._id.toString(),
        reason: "already_recorded",
      };
    }

    const now = new Date();
    const newReferredUserDoc = {
      email: rawEmail,
      userId: input.userId ? (typeof input.userId === "string" ? new ObjectId(input.userId) : input.userId) : null,
      partnerId: partner._id,
      partnerEmail: partner.email,
      affiliateCode: partner.affiliateCode || cleanCode,
      referralCode: partner.referralCode || cleanLowerCode,
      status: "signed_up" as const,
      plan: "Free",
      billingCycle: "none" as const,
      totalSpentUsd: 0,
      commissionEarnedUsd: 0,
      commissionEarned: 0,
      lastCommissionAmountUsd: 0,
      signedUpAt: now,
      convertedAt: null,
      lastPaymentAt: null,
      signupCountry: (input.country || "Unknown").trim(),
      createdAt: now,
      updatedAt: now,
    };


    let upsertResult;
    try {
      upsertResult = await db.collection(REFERRED_USERS_COLLECTION).updateOne(
        { email: rawEmail },
        { $setOnInsert: newReferredUserDoc },
        { upsert: true },
      );
    } catch (insertError: any) {
      if (insertError?.code === 11000 || insertError?.message?.includes("E11000")) {
        return {
          recorded: true,
          isPartnerCode: true,
          partnerId: partner._id.toString(),
          reason: "already_recorded",
        };
      }
      throw insertError;
    }

    if (!upsertResult.upsertedCount) {
      return {
        recorded: true,
        isPartnerCode: true,
        partnerId: partner._id.toString(),
        reason: "already_recorded",
      };
    }


    await db.collection(PARTNERSHIP_COLLECTION).updateOne(
      { _id: partner._id },
      {
        $inc: { activeReferrals: 1 },
        $set: {
          lastActiveAt: now,
          updatedAt: now,
        },
      },
    );

    await serverLogger.info("Partnership: Referred user signup recorded in referred_users", {
      partnerId: partner._id.toString(),
      partnerEmail: partner.email,
      referredEmail: rawEmail,
      affiliateCode: partner.affiliateCode,
    });

    return {
      recorded: true,
      isPartnerCode: true,
      partnerId: partner._id.toString(),
    };
  } catch (error) {
    await serverLogger.error(
      "Partnership: Failed to record referred user signup",
      error instanceof Error ? error : new Error(String(error)),
      { email: input.email, refCode: input.refCode },
    );
    return { recorded: false, isPartnerCode: false, reason: "database_error" };
  }
}


export async function handlePartnerSignupAttributionFromRequest(
  db: Db,
  req: NextRequest,
  email: string,
  country?: string | null,
  userId?: ObjectId | string | null,
): Promise<{ recorded: boolean; isPartnerCode: boolean; partnerId?: string; reason?: string }> {
  try {
    const refCode = readRefCodeForSignupAttribution(req);
    if (!refCode) {
      return { recorded: false, isPartnerCode: false, reason: "no_ref_cookie" };
    }

    return await recordPartnerUserSignup(db, {
      email,
      refCode,
      country,
      userId,
    });
  } catch (error) {
    return { recorded: false, isPartnerCode: false, reason: "request_parse_error" };
  }
}


export async function recordPartnerPaymentConversion(
  db: Db,
  input: RecordPartnerConversionInput,
): Promise<{ converted: boolean; partnerId?: string; commissionEarned?: number; reason?: string }> {
  const cleanEventId = (input.eventId || "").trim();
  let eventReserved = false;

  try {
    const rawEmail = (input.customerEmail || "").trim().toLowerCase();
    if (!rawEmail) {
      return { converted: false, reason: "missing_email" };
    }


    if (cleanEventId) {
      const existingEvent = await db.collection(PARTNER_CONVERSION_EVENTS_COLLECTION).findOne({
        eventId: cleanEventId,
      });
      if (existingEvent) {
        await serverLogger.info("Partnership: Payment conversion skipped - event already processed (idempotent)", {
          eventId: cleanEventId,
          customerEmail: rawEmail,
        });
        return {
          converted: true,
          partnerId: existingEvent.partnerId?.toString(),
          commissionEarned: existingEvent.commissionEarned,
          reason: "already_processed",
        };
      }
    }


    let referredUser = await db.collection(REFERRED_USERS_COLLECTION).findOne({
      email: rawEmail,
    });

    let partner: any = null;

    if (referredUser && referredUser.partnerId) {
      partner = await db.collection(PARTNERSHIP_COLLECTION).findOne({
        _id: typeof referredUser.partnerId === "string" ? new ObjectId(referredUser.partnerId) : referredUser.partnerId,
      });
    }


    if (!partner) {
      partner = await db.collection(PARTNERSHIP_COLLECTION).findOne({
        "referredUsers.email": rawEmail,
      });
    }

    if (!partner) {
      return { converted: false, reason: "not_a_partner_referral" };
    }


    const planLower = (input.planName || "").toLowerCase();
    const isAnnual =
      input.billingCycle === "annual" ||
      planLower.includes("annual") ||
      planLower.includes("yearly");
    const billingCycle: "monthly" | "annual" =
      input.billingCycle || (isAnnual ? "annual" : "monthly");


    let amountUsd = input.amountUsd;
    if (typeof amountUsd !== "number" || amountUsd <= 0) {
      let planType: "pro" | "business" | "enterprise" = "pro";
      if (planLower.includes("enterprise")) {
        planType = "enterprise";
      } else if (planLower.includes("business") || planLower.includes("team")) {
        planType = "business";
      } else {
        planType = "pro";
      }

      try {
        const { PricingService } = await import("@/lib/pricing.service");
        amountUsd = await PricingService.getPlanPrice(
          planType,
          isAnnual ? "yearly" : "monthly",
        );
      } catch (priceErr) {
        await serverLogger.warn("Partnership: Failed to get dynamic plan price from PricingService", {
          planName: input.planName,
          error: priceErr instanceof Error ? priceErr.message : String(priceErr),
        });
        amountUsd = 0;
      }
    }

    const commissionRatePercent = typeof partner.commissionRate === "number" ? partner.commissionRate : 30;
    const commissionEarned = Number(((amountUsd * commissionRatePercent) / 100).toFixed(2));
    const now = new Date();


    if (cleanEventId) {
      try {
        await db.collection(PARTNER_CONVERSION_EVENTS_COLLECTION).insertOne({
          eventId: cleanEventId,
          customerEmail: rawEmail,
          partnerId: partner._id,
          partnerEmail: partner.email,
          planName: input.planName,
          amountUsd,
          commissionEarned,
          billingCycle,
          createdAt: now,
        });
        eventReserved = true;
      } catch (dupError: any) {
        if (dupError?.code === 11000 || dupError?.message?.includes("E11000")) {
          await serverLogger.info("Partnership: Duplicate conversion event blocked by unique constraint", {
            eventId: cleanEventId,
            customerEmail: rawEmail,
          });
          return {
            converted: true,
            partnerId: partner._id.toString(),
            commissionEarned,
            reason: "already_processed",
          };
        }
        throw dupError;
      }
    }


    if (referredUser) {
      await db.collection(REFERRED_USERS_COLLECTION).updateOne(
        { _id: referredUser._id },
        {
          $set: {
            status: "active_subscriber",
            plan: input.planName,
            billingCycle,
            lastPaymentAt: now,
            lastCommissionAmountUsd: commissionEarned,
            updatedAt: now,
            ...(cleanEventId ? { lastEventId: cleanEventId } : {}),
            ...(referredUser.convertedAt ? {} : { convertedAt: now }),
          },
          $inc: {
            totalSpentUsd: amountUsd,
            commissionEarnedUsd: commissionEarned,
            commissionEarned: commissionEarned,
          },
          ...(cleanEventId ? { $addToSet: { processedEventIds: cleanEventId } } : {}),
        },
      );
    } else {

      await db.collection(PARTNERSHIP_COLLECTION).updateOne(
        {
          _id: partner._id,
          "referredUsers.email": rawEmail,
        },
        {
          $set: {
            "referredUsers.$.status": "active_subscriber",
            "referredUsers.$.plan": input.planName,
            "referredUsers.$.billingCycle": billingCycle,
            "referredUsers.$.lastPaymentAt": now,
            "referredUsers.$.lastCommissionAmountUsd": commissionEarned,
            "referredUsers.$.convertedAt": now,
            ...(cleanEventId ? { "referredUsers.$.lastEventId": cleanEventId } : {}),
          },
          $inc: {
            "referredUsers.$.totalSpentUsd": amountUsd,
            "referredUsers.$.commissionEarnedUsd": commissionEarned,
            "referredUsers.$.commissionEarned": commissionEarned,
          },
        },
      );
    }


    await db.collection(PARTNERSHIP_COLLECTION).updateOne(
      { _id: partner._id },
      {
        $inc: {
          conversions: 1,
          pendingCommission: commissionEarned,
          totalEarnings: commissionEarned,
        },
        $set: {
          lastActiveAt: now,
          updatedAt: now,
        },
      },
    );

    await serverLogger.info("Partnership: Payment conversion recorded for partner", {
      partnerId: partner._id.toString(),
      partnerEmail: partner.email,
      customerEmail: rawEmail,
      plan: input.planName,
      amountUsd,
      commissionEarned,
      eventId: cleanEventId || undefined,
    });

    return {
      converted: true,
      partnerId: partner._id.toString(),
      commissionEarned,
    };
  } catch (error) {

    if (cleanEventId && eventReserved) {
      await db
        .collection(PARTNER_CONVERSION_EVENTS_COLLECTION)
        .deleteOne({ eventId: cleanEventId })
        .catch(() => { });
    }

    await serverLogger.error(
      "Partnership: Failed to record payment conversion",
      error instanceof Error ? error : new Error(String(error)),
      { customerEmail: input.customerEmail, planName: input.planName, eventId: input.eventId },
    );
    return { converted: false, reason: "database_error" };
  }
}


export async function getPartnerByReferredUserEmail(
  db: Db,
  email: string,
): Promise<{ partnerId: string; partnerName: string; affiliateCode: string; email: string } | null> {
  const rawEmail = (email || "").trim().toLowerCase();
  if (!rawEmail) return null;


  const refUser = await db.collection(REFERRED_USERS_COLLECTION).findOne({
    email: rawEmail,
  });

  if (refUser && refUser.partnerId) {
    const partner = await db.collection(PARTNERSHIP_COLLECTION).findOne({
      _id: typeof refUser.partnerId === "string" ? new ObjectId(refUser.partnerId) : refUser.partnerId,
    });
    if (partner) {
      return {
        partnerId: partner._id.toString(),
        partnerName: partner.partnerName || partner.name || "Partner",
        affiliateCode: partner.affiliateCode || partner.referralCode || "",
        email: partner.email,
      };
    }
  }


  const legacyPartner = await db.collection(PARTNERSHIP_COLLECTION).findOne({
    "referredUsers.email": rawEmail,
  });

  if (!legacyPartner) return null;

  return {
    partnerId: legacyPartner._id.toString(),
    partnerName: legacyPartner.partnerName || legacyPartner.name || "Partner",
    affiliateCode: legacyPartner.affiliateCode || legacyPartner.referralCode || "",
    email: legacyPartner.email,
  };
}
