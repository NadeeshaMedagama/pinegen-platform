import { NextRequest, NextResponse } from "next/server";
import { parse } from "cookie";
import { connectToDatabase } from "@/lib/mongodb";
import { onboardingCompletePayloadSchema } from "@/lib/onboarding/completePayload";
import { customerHasCompletedOnboarding } from "@/lib/onboarding/customerOnboardingGate";
import { profileDocFromPayload } from "@/lib/onboarding/profile";
import { upsertOnboardingComplete } from "@/lib/onboarding/customerOnboardingCollection";
import type { ObjectId } from "mongodb";

function noStoreHeaders(res: NextResponse) {
  res.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
}

/**
 * Persist the onboarding questionnaire for the logged-in customer and clear
 * the `needsOnboarding` flag so /app can load normally.
 */
export async function POST(request: NextRequest) {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const token = parse(cookieHeader).auth_token;

    if (!token) {
      const res = NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
      noStoreHeaders(res);
      return res;
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      const res = NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 },
      );
      noStoreHeaders(res);
      return res;
    }

    const parsed = onboardingCompletePayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const res = NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
      noStoreHeaders(res);
      return res;
    }

    const { db } = await connectToDatabase();

    const customer = await db.collection("customers").findOne({ token });
    if (!customer) {
      const res = NextResponse.json(
        { error: "Session not found" },
        { status: 401 },
      );
      noStoreHeaders(res);
      return res;
    }

    const now = new Date();
    const sessionExpiresAt = customer.sessionExpiresAt
      ? new Date(customer.sessionExpiresAt as string | Date)
      : null;
    if (sessionExpiresAt && sessionExpiresAt < now) {
      const res = NextResponse.json(
        { error: "Session expired. Please sign in again." },
        { status: 401 },
      );
      noStoreHeaders(res);
      return res;
    }

    const alreadyFinished = customerHasCompletedOnboarding(
      customer as Record<string, unknown>,
    );
    if (alreadyFinished) {
      const res = NextResponse.json({
        ok: true,
        alreadyCompleted: true,
      });
      noStoreHeaders(res);
      return res;
    }

    const profile = profileDocFromPayload(parsed.data);
    const customerId = customer._id as ObjectId;

    // 1. Clear the onboarding gate — only needsOnboarding stays on customers.
    //    onboardingProfile + onboardingCompletedAt are no longer written here;
    //    rich data goes to the customer_onboarding collection instead.
    await db.collection("customers").updateOne(
      { _id: customerId },
      {
        $set: {
          needsOnboarding: false,
          updatedAt: now.toISOString(),
        },
      },
    );

    // 2. Persist full profile to the dedicated customer_onboarding collection.
    await upsertOnboardingComplete(
      db,
      customerId,
      customer.email as string,
      profile,
      parsed.data.completedSteps,
      parsed.data.skippedSteps,
      now
    );

    const res = NextResponse.json({ ok: true, alreadyCompleted: false });
    noStoreHeaders(res);
    return res;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    const res = NextResponse.json({ error: message }, { status: 500 });
    noStoreHeaders(res);
    return res;
  }
}
