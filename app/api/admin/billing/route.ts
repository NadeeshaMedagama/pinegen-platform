import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireAdminAccess } from "@/lib/adminAuth";

function normalizeProvider(payment: Record<string, any>): "stripe" | "paddle" | "unknown" {
  if (typeof payment.provider === "string") {
    const provider = payment.provider.toLowerCase();
    if (provider === "stripe" || provider === "paddle") return provider;
  }
  if (payment.stripeSessionId || payment.stripeInvoiceId || payment.stripeCustomerId) {
    return "stripe";
  }
  if (payment.paddleTransactionId || payment.paddleCustomerId || payment.paddleSubscriptionId) {
    return "paddle";
  }
  return "unknown";
}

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

    const emailFilter = String(
      request.nextUrl.searchParams.get("email") || ""
    ).trim().toLowerCase();
    const providerFilter = String(
      request.nextUrl.searchParams.get("provider") || ""
    ).trim().toLowerCase();

    const query: Record<string, any> = {};
    if (emailFilter) query.email = emailFilter;
    if (providerFilter === "stripe" || providerFilter === "paddle") {
      query.$or = [{ provider: providerFilter }];
      if (providerFilter === "stripe") {
        query.$or.push({ stripeInvoiceId: { $exists: true } }, { stripeSessionId: { $exists: true } });
      } else {
        query.$or.push({ paddleTransactionId: { $exists: true } });
      }
    }

    const { db } = await connectToDatabase();
    const payments = await db
      .collection("payments")
      .find(query)
      .sort({ paidAt: -1, _id: -1 })
      .limit(limit)
      .toArray();

    const items = payments.map((payment: Record<string, any>) => ({
      id: String(payment._id),
      email: payment.email || null,
      provider: normalizeProvider(payment),
      amount: Number(payment.amount || 0),
      currency: String(payment.currency || "USD").toUpperCase(),
      paymentStatus: payment.paymentStatus || "unknown",
      package: payment.package || null,
      billingType: payment.billingType || null,
      paidAt: payment.paidAt || null,
      isAutoRenewal: Boolean(payment.isAutoRenewal),
      stripeInvoiceId: payment.stripeInvoiceId || null,
      stripeSessionId: payment.stripeSessionId || null,
      stripeCustomerId: payment.stripeCustomerId || null,
      paddleTransactionId: payment.paddleTransactionId || null,
      paddleCustomerId: payment.paddleCustomerId || null,
      paddleSubscriptionId: payment.paddleSubscriptionId || null,
      nextBillingDate: payment.nextBillingDate || null,
    }));

    return NextResponse.json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || "Failed to fetch billing transactions",
      },
      { status: 500 }
    );
  }
}
