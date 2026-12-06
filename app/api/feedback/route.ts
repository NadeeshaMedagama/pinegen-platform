import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";

type FeedbackType =
  | "STRATEGY_DETAILED"
  | "STRATEGY_SIMPLE"
  | "PAGE_FEEDBACK"
  | "ACCOUNT_DELETION"
  | "SUBSCRIPTION_CANCELLATION";
type ActionType = "THUMBS_UP" | "THUMBS_DOWN" | "SUBMIT" | "SKIP" | "CLOSE";
type FeedbackCategory = "Suggestion" | "Issue" | "Compliment" | null;

interface FeedbackPayload {
  user_email?: string | null;
  feedback_type: FeedbackType;
  action_type: ActionType;
  rating?: number | null;
  category?: FeedbackCategory;
  message?: string | null;
  session_id?: string | null;
  reason?: string | null;
  decision?: string | null;
}

const FEEDBACK_TYPES: FeedbackType[] = [
  "STRATEGY_DETAILED",
  "STRATEGY_SIMPLE",
  "PAGE_FEEDBACK",
  "ACCOUNT_DELETION",
  "SUBSCRIPTION_CANCELLATION",
];
const FEEDBACK_TYPE_LABELS: Record<FeedbackType, string> = {
  STRATEGY_DETAILED: "Feedback with Text",
  STRATEGY_SIMPLE: "Basic Feedback",
  PAGE_FEEDBACK: "Full Page Feedback",
  ACCOUNT_DELETION: "Account Deletion Feedback",
  SUBSCRIPTION_CANCELLATION: "Subscription Cancellation Feedback",
};
const ACTION_TYPES: ActionType[] = [
  "THUMBS_UP",
  "THUMBS_DOWN",
  "SUBMIT",
  "SKIP",
  "CLOSE",
];
const CATEGORIES: Array<Exclude<FeedbackCategory, null>> = [
  "Suggestion",
  "Issue",
  "Compliment",
];

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as FeedbackPayload;
    const {
      user_email = null,
      feedback_type,
      action_type,
      rating = null,
      category = null,
      message = null,
      session_id = null,
      reason = null,
      decision = null,
    } = body;

    if (!FEEDBACK_TYPES.includes(feedback_type)) {
      return NextResponse.json(
        { error: "Invalid feedback_type" },
        { status: 400 },
      );
    }

    if (!ACTION_TYPES.includes(action_type)) {
      return NextResponse.json({ error: "Invalid action_type" }, { status: 400 });
    }

    if (
      feedback_type === "PAGE_FEEDBACK" &&
      action_type === "SUBMIT" &&
      (typeof rating !== "number" || rating < 1 || rating > 5)
    ) {
      return NextResponse.json(
        { error: "rating is required for PAGE_FEEDBACK submit" },
        { status: 400 },
      );
    }

    if (category && !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    const normalizedMessage =
      typeof message === "string" && message.trim().length > 0
        ? message.trim()
        : null;

    const has_message = Boolean(normalizedMessage);

    const { db } = await connectToDatabase();
    const feedbackTypeLabel = FEEDBACK_TYPE_LABELS[feedback_type];
    const result = await db.collection("feedback").insertOne({
      user_email: user_email || null,
      feedback_type: feedbackTypeLabel,
      feedback_type_key: feedback_type,
      action_type,
      rating: typeof rating === "number" ? rating : null,
      category: category || null,
      message: normalizedMessage,
      has_message,
      reason:
        typeof reason === "string" && reason.trim().length > 0
          ? reason.trim()
          : null,
      decision:
        typeof decision === "string" && decision.trim().length > 0
          ? decision.trim()
          : null,
      timestamp: new Date(),
      session_id: session_id || null,
    });

    return NextResponse.json({ success: true, id: String(result.insertedId) });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 },
    );
  }
}
