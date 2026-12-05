export type FeedbackType =
  | "STRATEGY_DETAILED"
  | "STRATEGY_SIMPLE"
  | "PAGE_FEEDBACK"
  | "ACCOUNT_DELETION"
  | "SUBSCRIPTION_CANCELLATION";

export type FeedbackActionType =
  | "THUMBS_UP"
  | "THUMBS_DOWN"
  | "SUBMIT"
  | "SKIP"
  | "CLOSE";

export type FeedbackCategory = "Suggestion" | "Issue" | "Compliment" | null;

export interface FeedbackEventPayload {
  user_email?: string | null;
  feedback_type: FeedbackType;
  action_type: FeedbackActionType;
  rating?: number | null;
  category?: FeedbackCategory;
  message?: string | null;
  session_id?: string | null;
  reason?: string | null;
  decision?: string | null;
}
