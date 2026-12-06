import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "@/lib/mongodb";
import { resolveReferrerIdFromReferral } from "@/lib/referral/consolidated/referralQueries";
import {
  findFlatReferralByEntryId,
  updateFlatReferralByEntryId,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import { refreshReferralStatsForUser } from "@/lib/referral/refreshReferralStats";
import { requireAdminAccess } from "@/lib/adminAuth";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const access = requireAdminAccess(request);
  if (access.ok === false) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid referral id" }, { status: 400 });
  }

  let body: { action?: string; note?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { db } = await connectToDatabase();
  const referralId = new ObjectId(id);
  const referral = await findFlatReferralByEntryId(db, referralId);

  if (!referral) {
    return NextResponse.json({ error: "Referral not found" }, { status: 404 });
  }

  const now = new Date();
  const referrerId = await resolveReferrerIdFromReferral(db, referral);

  if (body.action === "resolve_fraud") {
    const resolvedFlags = (referral.fraudFlags ?? []).map((flag) =>
      flag.resolvedAt ? flag : { ...flag, resolvedAt: now },
    );

    await updateFlatReferralByEntryId(db, referralId, {
      status: "verified",
      verifiedAt: referral.verifiedAt ?? now,
      fraudFlags: resolvedFlags,
    });

    if (referrerId) {
      await refreshReferralStatsForUser(db, referrerId);
    }
    return NextResponse.json({ success: true });
  }

  if (body.action === "reject") {
    const manualFlag = {
      flagType: "manual" as const,
      description: body.note || "Rejected by admin",
      autoFlagged: false,
      reviewedBy: null,
      resolvedAt: now,
      createdAt: now,
    };

    await updateFlatReferralByEntryId(
      db,
      referralId,
      { status: "rejected" },
      { push: { fraudFlags: manualFlag } },
    );

    if (referrerId) {
      await refreshReferralStatsForUser(db, referrerId);
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
