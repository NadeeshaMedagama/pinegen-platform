// Payload sent to POST /api/thread-feedback
export interface ThreadFeedbackPayload {
  thread_id: string;
  message_index: number;
  action_type: 'up' | 'down' | 'none' | null;
  message_id?: string;
  timestamp: string;
  // prompt and output are intentionally NOT sent – not stored on backend
}

// Shape of each prompt entry returned by GET /api/thread-feedback
export interface ThreadFeedbackPrompt {
  message_index: number;
  action_type: 'up' | 'down';
  message_id?: string;
  timestamp: string;
  created_at: string;
  updated_at: string;
}

// Response shape from GET /api/thread-feedback
export interface ThreadFeedbackResponse {
  prompts: ThreadFeedbackPrompt[];
}

// Fetch all feedback ratings for a specific thread
export const fetchThreadFeedback = async (
  threadId: string
): Promise<ThreadFeedbackResponse | null> => {
  try {
    const response = await fetch(
      `/api/thread-feedback?thread_id=${encodeURIComponent(threadId)}`
    );
    if (!response.ok) {
      console.error("Failed to fetch thread feedback", response.statusText);
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching thread feedback:", error);
    return null;
  }
};

// Submit or undo feedback for a single message
export const submitThreadFeedback = async (
  payload: ThreadFeedbackPayload
): Promise<void> => {
  const response = await fetch("/api/thread-feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to submit feedback");
  }
};
