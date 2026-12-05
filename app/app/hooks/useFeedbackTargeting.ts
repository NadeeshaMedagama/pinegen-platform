"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FeedbackEvent,
  decideFeedback,
  reduceFeedbackState,
} from "../components/feedback/feedbackEligibility";
import {
  FeedbackState,
  FeedbackStateAdapter,
  createInitialFeedbackState,
  createLocalStorageFeedbackStateAdapter,
} from "../components/feedback/feedbackState";
import { subscribeToFeedbackOutcomes } from "../components/feedback/feedbackEvents";
import { FeedbackActionType, FeedbackType } from "../components/feedback/types";
import { FEEDBACK_TRIGGERS } from "../components/feedback/feedback-rules";
import feedbackConfig from "../components/feedback/feedback-config.json";

/**
 * Single React surface for centralized feedback targeting.
 *
 * Responsibilities:
 *  - Hydrate persistent state from a swappable storage adapter.
 *  - Translate normalized app events into state updates and decisions.
 *  - Expose ONE feedback type to render at any given time.
 *  - Listen to feedback action outcomes (submit/skip/close) emitted by the
 *    feedback API helper and update state accordingly.
 *
 * The hook never touches the database directly. Persistence is delegated to
 * the adapter (default: `localStorage`) so the surface can later be swapped
 * for an authenticated server-owned route without touching consumers.
 */

export interface UseFeedbackTargetingOptions {
  /**
   * Stable identifier used to scope persistent state. Authenticated email is
   * preferred; falls back to a device-scoped identifier when not signed in.
   */
  scope: string;
  /** When false the hook becomes a no-op (for instance for tester accounts). */
  enabled: boolean;
  /** Optional adapter override. Defaults to localStorage adapter. */
  adapter?: FeedbackStateAdapter;
  /** Override for tests and manual triggering experiments. */
  now?: () => number;
}

export interface FeedbackTargeting {
  pendingFeedbackType: FeedbackType | null;
  pendingReason: string | null;
  /** Dispatch a normalized feedback event; safe even when targeting is disabled. */
  dispatch: (event: FeedbackEvent) => void;
  /** Mark a feedback flow as actually rendered to the user. */
  recordShown: (type: FeedbackType) => void;
  /** Clear the current pending decision (call after the modal flow finishes). */
  clearPending: () => void;
  /** Snapshot of current state, for diagnostics/tests. */
  state: FeedbackState | null;
}

const TARGETING_ENABLED =
  (feedbackConfig as { targeting?: { enabled?: boolean } }).targeting
    ?.enabled !== false;
const DEFAULT_CLOCK = Date.now;

function ensureSessionId(): string {
  const key = "feedback_session_id";
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return "";
  }
}

function actionToEventKind(
  action: FeedbackActionType,
): FeedbackEvent["kind"] | null {
  if (action === "SUBMIT") return "feedback_submitted";
  if (action === "SKIP") return "feedback_skipped";
  if (action === "CLOSE") return "feedback_dismissed";
  return null;
}

export function useFeedbackTargeting(
  options: UseFeedbackTargetingOptions,
): FeedbackTargeting {
  const { scope, enabled, adapter, now } = options;
  const clock = now ?? DEFAULT_CLOCK;

  const adapterRef = useRef<FeedbackStateAdapter | null>(null);
  if (!adapterRef.current) {
    adapterRef.current = adapter ?? createLocalStorageFeedbackStateAdapter();
  }
  const stateRef = useRef<FeedbackState | null>(null);
  const [stateSnapshot, setStateSnapshot] = useState<FeedbackState | null>(
    null,
  );
  const [pending, setPending] = useState<{
    type: FeedbackType;
    reason: string;
  } | null>(null);
  const sessionStartedScopeRef = useRef<string | null>(null);

  const isTargetingEnabled = TARGETING_ENABLED && enabled;

  const persist = useCallback(
    (next: FeedbackState) => {
      if (!scope) return;
      stateRef.current = next;
      setStateSnapshot(next);
      adapterRef.current?.save(scope, next);
    },
    [scope],
  );

  const ingest = useCallback(
    (event: FeedbackEvent): FeedbackState | null => {
      if (!isTargetingEnabled) return null;
      const current = stateRef.current;
      if (!current) return null;
      const next = reduceFeedbackState(current, event);
      persist(next);
      return next;
    },
    [isTargetingEnabled, persist],
  );

  const dispatch = useCallback(
    (event: FeedbackEvent) => {
      if (!isTargetingEnabled) return;
      const next = ingest(event);
      if (!next) return;
      const decision = decideFeedback(next, event, event.now);
      if (decision && !pending) {
        setPending({ type: decision.type, reason: decision.reason });
      }
    },
    [isTargetingEnabled, ingest, pending],
  );

  const recordShown = useCallback(
    (type: FeedbackType) => {
      if (!isTargetingEnabled) return;
      ingest({ kind: "feedback_shown", type, now: clock() });
    },
    [clock, ingest, isTargetingEnabled],
  );

  const clearPending = useCallback(() => {
    setPending(null);
  }, []);

  // Hydrate from storage on mount / scope change and emit a session_started
  // event for THIS scope at most once per mount.
  useEffect(() => {
    if (!isTargetingEnabled) {
      stateRef.current = null;
      setStateSnapshot(null);
      return;
    }
    if (!scope) return;

    const sessionId = ensureSessionId();
    const existing = adapterRef.current?.load(scope) ?? null;
    const initialState =
      existing ?? createInitialFeedbackState(clock());
    const lastSessionAt = initialState.user.lastSessionAt;
    const isReturningSession =
      lastSessionAt > 0 &&
      clock() - lastSessionAt >= FEEDBACK_TRIGGERS.returningUserMinGapMs;

    stateRef.current = initialState;
    setStateSnapshot(initialState);

    if (sessionStartedScopeRef.current !== scope) {
      sessionStartedScopeRef.current = scope;
      const next = reduceFeedbackState(initialState, {
        kind: "session_started",
        sessionId,
        now: clock(),
        isReturningSession,
      });
      persist(next);
    }
  }, [clock, isTargetingEnabled, persist, scope]);

  // Subscribe to outcomes from the feedback submission API helper.
  useEffect(() => {
    if (!isTargetingEnabled) return;
    const unsubscribe = subscribeToFeedbackOutcomes((event) => {
      const eventKind = actionToEventKind(event.action);
      if (!eventKind) return;
      ingest({
        kind: eventKind,
        type: event.type,
        now: event.at,
      } as FeedbackEvent);
    });
    return unsubscribe;
  }, [ingest, isTargetingEnabled]);

  return useMemo(
    () => ({
      pendingFeedbackType: pending?.type ?? null,
      pendingReason: pending?.reason ?? null,
      dispatch,
      recordShown,
      clearPending,
      state: stateSnapshot,
    }),
    [clearPending, dispatch, pending, recordShown, stateSnapshot],
  );
}
