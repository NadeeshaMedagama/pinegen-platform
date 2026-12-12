"use client";

import { emitFeedbackOutcome } from "./feedbackEvents";
import { FeedbackEventPayload } from "./types";

export async function submitFeedbackEvent(payload: FeedbackEventPayload) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  // Publish a local outcome event regardless of server response so the
  // centralized targeting hook can update its session state immediately even
  // if the server write is slow. Server failures are still surfaced via the
  // existing throw below.
  try {
    emitFeedbackOutcome({
      type: payload.feedback_type,
      action: payload.action_type,
      at: Date.now(),
    });
  } catch {
    // Defensive: never break submission on observer errors.
  }

  if (!response.ok) {
    throw new Error("Failed to save feedback");
  }

  return response.json();
}
