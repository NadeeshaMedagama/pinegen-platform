import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireAdminAccess } from "@/lib/adminAuth";
import { serverLogger } from "@/lib/serverLogger";
import {
  MAX_PENDING_ATTRIBUTION_ATTEMPTS,
  processAllPendingReferralAttributions,
  REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION,
} from "@/lib/referral/pendingAttribution";

const COLLECTION = REFERRAL_PENDING_ATTRIBUTIONS_COLLECTION;

/**
 * GET - pending attribution queue summary (admin).
 * POST - drain pending rows (manual / ops; server also drains on boot and referral traffic).
 *
 * Auth: `x-admin-key: <ADMIN_SECRET_KEY>`
 * Query: `limit` (default 50, max 200) - POST only
 */
export async function GET(request: NextRequest) {
  const access = requireAdminAccess(request);
  if (access.ok === false) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const previewLimit = Math.min(
    50,
    Math.max(1, Number(request.nextUrl.searchParams.get("preview") || 20)),
  );

  try {
    const { db } = await connectToDatabase();
    const [
      pendingCount,
      processingCount,
      failedCount,
      completedCount,
      preview,
    ] = await Promise.all([
      db.collection(COLLECTION).countDocuments({ status: "pending" }),
      db.collection(COLLECTION).countDocuments({ status: "processing" }),
      db.collection(COLLECTION).countDocuments({ status: "failed" }),
      db.collection(COLLECTION).countDocuments({ status: "completed" }),
      db
        .collection(COLLECTION)
        .find({ status: { $in: ["pending", "processing"] } })
        .sort({ updatedAt: 1 })
        .limit(previewLimit)
        .project({
          referredUserId: 1,
          referredEmail: 1,
          refCode: 1,
          status: 1,
          attempts: 1,
          lastError: 1,
          processingStartedAt: 1,
          updatedAt: 1,
        })
        .toArray(),
    ]);

    return NextResponse.json({
      pending: pendingCount,
      processing: processingCount,
      failed: failedCount,
      completed: completedCount,
      maxAttempts: MAX_PENDING_ATTRIBUTION_ATTEMPTS,
      preview,
    });
  } catch (error) {
    await serverLogger.error(
      "admin/referrals/process-pending GET failed",
      error instanceof Error ? error : new Error(String(error)),
    );
    return NextResponse.json(
      { error: "Failed to load pending attribution queue" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const access = requireAdminAccess(request);
  if (access.ok === false) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const limitParam = Number(request.nextUrl.searchParams.get("limit") || 50);
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(200, Math.floor(limitParam)))
    : 50;

  try {
    const { db } = await connectToDatabase();
    const result = await processAllPendingReferralAttributions(db, { limit });

    // Count both pending + processing so ops see all work that still needs to run.
    const remainingPending = await db
      .collection(COLLECTION)
      .countDocuments({ status: { $in: ["pending", "processing"] } });

    return NextResponse.json({
      success: true,
      remainingPending,
      ...result,
    });
  } catch (error) {
    await serverLogger.error(
      "admin/referrals/process-pending POST failed",
      error instanceof Error ? error : new Error(String(error)),
    );
    return NextResponse.json(
      { error: "Failed to process pending attributions" },
      { status: 500 },
    );
  }
}
