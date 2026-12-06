import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireReferralAuthUser } from "@/lib/referral/requireReferralAuth";
import { getAffiliateDashboardData } from "@/lib/affiliates/getAffiliateDashboard";
import { serverLogger } from "@/lib/serverLogger";
import { ObjectId } from "mongodb";

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireReferralAuthUser(req);

    if (!authUser) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const { db } = await connectToDatabase();
    const userId = new ObjectId(String(authUser._id));

    const data = await getAffiliateDashboardData(db, userId);

    return NextResponse.json(data);
  } catch (error) {
    await serverLogger.error(
      "api/affiliates/me failed",
      error instanceof Error ? error : new Error(String(error)),
    );
    return NextResponse.json(
      { error: "Failed to load dashboard data" },
      { status: 500 },
    );
  }
}
