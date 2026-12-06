import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  getAuthTokenFromRequest,
  applyNoStoreHeaders,
} from "@/lib/authSession";

type TrackingAction = "ping" | "exit" | "skip";

const VALID_ACTIONS: ReadonlySet<TrackingAction> = new Set(["ping", "exit", "skip"]);

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user via session token cookie
    const token = getAuthTokenFromRequest(request);

    if (!token) {
      const response = NextResponse.json(
        { error: "Authentication token missing" },
        { status: 401 }
      );
      return applyNoStoreHeaders(response);
    }

    // 2. Parse and validate JSON request body
    let body: any;
    try {
      body = await request.json();
    } catch {
      const response = NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
      return applyNoStoreHeaders(response);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      const response = NextResponse.json(
        { error: "Invalid payload format" },
        { status: 400 }
      );
      return applyNoStoreHeaders(response);
    }

    const { step, action } = body;

    // Validate step: must be a non-empty string and within reasonable length
    if (
      typeof step !== "string" ||
      step.trim().length === 0 ||
      step.length > 100
    ) {
      const response = NextResponse.json(
        { error: "Invalid or missing 'step' string" },
        { status: 400 }
      );
      return applyNoStoreHeaders(response);
    }

    // Validate action: must be strictly "ping" or "exit"
    if (typeof action !== "string" || !VALID_ACTIONS.has(action as TrackingAction)) {
      const response = NextResponse.json(
        { error: "Invalid 'action'. Must be 'ping' or 'exit'" },
        { status: 400 }
      );
      return applyNoStoreHeaders(response);
    }

    const normalizedStep = step.trim();
    const normalizedAction = action as TrackingAction;

    // 3. Connect to MongoDB and verify customer session
    const { db } = await connectToDatabase();

    const user = await db.collection("customers").findOne(
      { token },
      {
        projection: {
          _id: 1,
          email: 1,
          sessionExpiresAt: 1,
        },
      }
    );

    if (!user || !user.email) {
      const response = NextResponse.json(
        { error: "Unauthorized user session" },
        { status: 401 }
      );
      return applyNoStoreHeaders(response);
    }

    // Check session expiry
    const now = new Date();
    const sessionExpiresAt = user.sessionExpiresAt
      ? new Date(user.sessionExpiresAt)
      : null;

    if (sessionExpiresAt && sessionExpiresAt < now) {
      const response = NextResponse.json(
        { error: "Session expired. Please log in again." },
        { status: 401 }
      );
      return applyNoStoreHeaders(response);
    }

    // 4. Determine status based on action and step
    let status: "abandoned" | "completed" | "active";
    if (normalizedStep.toLowerCase() === "completed") {
      status = "completed";
    } else if (normalizedAction === "exit") {
      status = "abandoned";
    } else {
      status = "active";
    }

    // 5. Check existing status to avoid regressing from "completed"
    if (status !== "completed") {
      const existingRecord = await db.collection("onboarding_tracking").findOne(
        { email: user.email },
        { projection: { status: 1 } }
      );
      if (existingRecord?.status === "completed") {
        // Do not overwrite completed status
        const response = NextResponse.json({ success: true, note: "Already completed" });
        return applyNoStoreHeaders(response);
      }
    }

    // 6. Upsert tracking record in onboarding_tracking collection
    await db.collection("onboarding_tracking").updateOne(
      { email: user.email },
      {
        $set: {
          customerId: user._id,
          email: user.email,
          currentStep: normalizedStep,
          lastActivityAt: now,
          status,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    const response = NextResponse.json({ success: true });
    return applyNoStoreHeaders(response);
  } catch (error: any) {
    console.error("[OnboardingTrackProgress] Error tracking progress:", error);
    const response = NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
    return applyNoStoreHeaders(response);
  }
}
