"use client";

import { FeedbackActionType, FeedbackType } from "./types";

/**
 * Lightweight in-process event bus that lets the centralized targeting hook
 * react to outcomes from individual feedback modals (submit / skip / close)
 * without modifying every modal component.
 *
 * The existing `submitFeedbackEvent` API call publishes here automatically, so
 * any feedback flow that uses it is wired in without further changes.
 */

export interface FeedbackOutcomeEvent {
  type: FeedbackType;
  action: FeedbackActionType;
  /** ms since epoch when the outcome happened. */
  at: number;
}

type Listener = (event: FeedbackOutcomeEvent) => void;

const listeners = new Set<Listener>();

export function emitFeedbackOutcome(event: FeedbackOutcomeEvent): void {
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // Listener errors must never break a feedback flow.
    }
  });
}

export function subscribeToFeedbackOutcomes(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
