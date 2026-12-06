import { NextRequest, NextResponse } from "next/server";
import Joi from "joi";
import { ObjectId } from "mongodb";
import {
  buildReferralSignupLink,
} from "@/lib/referral/buildReferralLink";
import { ensureReferralCode } from "@/lib/referral/ensureReferralCode";
import { requireReferralAuthUser } from "@/lib/referral/requireReferralAuth";
import { getReferralUsersList } from "@/lib/referral/getReferralDetails";
import { REFERRAL_USERS_PAGE_SIZE } from "@/lib/referral/constants";
import { connectToDatabase } from "@/lib/mongodb";
import { getReferralDashboardStats } from "@/lib/referral/getReferralDashboard";
import { serverLogger } from "@/lib/serverLogger";
import { maybeDrainPendingAttributionQueue } from "@/lib/referral/pendingAttributionDrain";
import type { ReferralMeResponse } from "@/lib/referral/referralMeTypes";

const querySchema = Joi.object({
  page: Joi.number().integer().min(1).max(100).default(1),
});

const authEmailSchema = Joi.string()
  .email()
  .required();

export async function GET(req: NextRequest) {
  const authUser = await requireReferralAuthUser(req);
  if (!authUser) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 },
    );
  }

  const { error: emailError } = authEmailSchema.validate(authUser.email);
  if (emailError) {
    return NextResponse.json(
      { error: "Invalid authenticated user email" },
      { status: 401 },
    );
  }

  const userIdRaw = authUser._id;
  if (!userIdRaw || !ObjectId.isValid(String(userIdRaw))) {
    return NextResponse.json(
      { error: "Invalid authenticated user" },
      { status: 401 },
    );
  }
  const userId = new ObjectId(String(userIdRaw));
  const normalizedEmail = authUser.email.toLowerCase().trim();

  maybeDrainPendingAttributionQueue();

  const pageParam = req.nextUrl.searchParams.get("page");
  const { error: queryError, value: queryValue } = querySchema.validate({
    page: pageParam === null || pageParam === "" ? 1 : Number(pageParam),
  });
  if (queryError) {
    return NextResponse.json(
      { error: queryError.details[0]?.message || "Invalid page parameter" },
      { status: 400 },
    );
  }
  const page = queryValue.page as number;
  const usersOnly =
    req.nextUrl.searchParams.get("usersOnly") === "1" && page > 1;

  const partialErrors: Record<string, string> = {};

  if (usersOnly) {
    try {
      const { db } = await connectToDatabase();
      let users: ReferralMeResponse["users"] = [];
      let totalUsers = 0;
      try {
        const usersResult = await getReferralUsersList(
          db,
          userId,
          page,
          REFERRAL_USERS_PAGE_SIZE,
          normalizedEmail,
        );
        users = usersResult.users;
        totalUsers = usersResult.totalUsers;
      } catch (error) {
        await serverLogger.error(
          "referral/me getReferralUsersList failed (usersOnly)",
          error instanceof Error ? error : new Error(String(error)),
          { userId: userId.toHexString(), page },
        );
        partialErrors.users = "Failed to load referred users";
      }

      const hasPartialUsersError = Object.keys(partialErrors).length > 0;
      const body: ReferralMeResponse = {
        usersOnly: true,
        users,
        ...(hasPartialUsersError
          ? { errors: partialErrors }
          : {
              pagination: {
                page,
                total: totalUsers,
                pageSize: REFERRAL_USERS_PAGE_SIZE,
              },
            }),
      };
      return NextResponse.json(body);
    } catch (error) {
      await serverLogger.error(
        "referral/me usersOnly failed",
        error instanceof Error ? error : new Error(String(error)),
        { userId: userId.toHexString(), page },
      );
      return NextResponse.json(
        { error: "Failed to load referred users" },
        { status: 500 },
      );
    }
  }

  let referralCode: string;
  try {
    referralCode = await ensureReferralCode(normalizedEmail);
  } catch (error) {
    await serverLogger.error(
      "referral/me ensureReferralCode failed",
      error instanceof Error ? error : new Error(String(error)),
      { userId: userId.toHexString() },
    );
    return NextResponse.json(
      { error: "Failed to load referral code" },
      { status: 500 },
    );
  }
  const referralLink = buildReferralSignupLink(referralCode);

  let db;
  let dashboard;
  try {
    ({ db } = await connectToDatabase());
    dashboard = await getReferralDashboardStats(db, userId);
  } catch (error) {
    await serverLogger.error(
      "referral/me getReferralDashboardStats failed",
      error instanceof Error ? error : new Error(String(error)),
      { userId: userId.toHexString() },
    );
    return NextResponse.json(
      { error: "Failed to load referral dashboard stats" },
      { status: 500 },
    );
  }

  let users: ReferralMeResponse["users"] = [];
  let totalUsers = dashboard.detailStats.signups;
  try {
    const usersResult = await getReferralUsersList(
      db,
      userId,
      page,
      REFERRAL_USERS_PAGE_SIZE,
      normalizedEmail,
    );
    users = usersResult.users;
    totalUsers = usersResult.totalUsers;
  } catch (error) {
    await serverLogger.error(
      "referral/me getReferralUsersList failed",
      error instanceof Error ? error : new Error(String(error)),
      { userId: userId.toHexString(), page },
    );
    partialErrors.users = "Failed to load referred users";
    totalUsers = dashboard.detailStats.signups;
  }

  const body: ReferralMeResponse = {
    referralCode,
    referralLink,
    stats: {
      totalCredits: dashboard.totalCredits,
      availableCredits: dashboard.availableCredits,
      pendingCredits: dashboard.pendingCredits,
      referredCount: dashboard.detailStats.signups,
    },
    detailStats: dashboard.detailStats,
    users,
    pagination: {
      page,
      total: totalUsers,
      pageSize: REFERRAL_USERS_PAGE_SIZE,
    },
  };

  if (Object.keys(partialErrors).length > 0) {
    body.errors = partialErrors;
  }

  return NextResponse.json(body);
}
