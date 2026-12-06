import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireAdminAccess } from "@/lib/adminAuth";
import { listFlatReferralsForAdminPage } from "@/lib/referral/consolidated/referrerBundleStorage";

export async function GET(request: NextRequest) {
  const access = requireAdminAccess(request);
  if (access.ok === false) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const limitParam = Number(request.nextUrl.searchParams.get("limit") || 50);
  const pageParam = Number(request.nextUrl.searchParams.get("page") || 1);
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(200, Math.floor(limitParam)))
    : 50;
  const page = Number.isFinite(pageParam) ? Math.max(1, Math.floor(pageParam)) : 1;

  const { db } = await connectToDatabase();

  const { entries: referrals, total, pageSize } =
    await listFlatReferralsForAdminPage(db, page, limit);

  const fraudFlags = referrals.flatMap((referral) => {
    const flags = referral.fraudFlags ?? [];
    return flags
      .filter((f: { resolvedAt?: Date | null }) => !f.resolvedAt)
      .map(
        (f: {
          flagType: string;
          description: string;
          autoFlagged: boolean;
          createdAt: Date;
        }) => ({
          referralId: referral._id,
          referredEmail: referral.referredEmail,
          referrerEmail: referral.referrerEmail,
          ...f,
        }),
      );
  });

  return NextResponse.json({
    referrals,
    fraudFlags,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
