import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireAdminAccess } from "@/lib/adminAuth";

export async function GET(request: NextRequest) {
  try {
    const access = requireAdminAccess(request);
    if (access.ok === false) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const limitParam = Number(request.nextUrl.searchParams.get("limit") || 100);
    const limit = Number.isFinite(limitParam)
      ? Math.max(1, Math.min(500, Math.floor(limitParam)))
      : 100;
    const email = String(request.nextUrl.searchParams.get("email") || "")
      .trim()
      .toLowerCase();
    const status = String(request.nextUrl.searchParams.get("status") || "")
      .trim()
      .toLowerCase();
    const provider = String(request.nextUrl.searchParams.get("provider") || "")
      .trim()
      .toLowerCase();

    const query: Record<string, unknown> = {};
    if (email) query.email = email;
    if (status) query.status = status;
    if (provider) query.provider = provider;

    const { db } = await connectToDatabase();
    const rows = await db
      .collection("creditPurchaseTransactions")
      .find(query)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .toArray();

    return NextResponse.json({
      success: true,
      count: rows.length,
      items: rows.map((row: Record<string, any>) => ({
        id: String(row._id),
        userId: row.email || null,
        email: row.email || null,
        purchasedCreditAmount: Number(row.creditsPurchased || 0),
        amount: row.amount ?? null,
        currency: row.currency || "usd",
        dateTime: row.createdAt || null,
        transactionReference:
          row.transactionRef || row.checkoutSessionId || null,
        checkoutSessionId: row.checkoutSessionId || null,
        status: row.status || "unknown",
        provider: row.provider || "unknown",
        package: row.package || null,
        creditsApplied: row.creditsApplied === true,
        paidAt: row.paidAt || null,
        updatedAt: row.updatedAt || null,
        failureReason: row.failureReason || null,
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to fetch credit transactions" },
      { status: 500 }
    );
  }
}
