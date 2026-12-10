import { FeedbackType } from "./types";

/**
 * Persistent state shape backing the feedback eligibility engine.
 *
 * The engine NEVER reaches a database directly. Reads/writes go through a
 * `FeedbackStateAdapter` so that storage can later be swapped (e.g. moved
 * behind an authenticated API route) without touching the eligibility logic.
 */
export interface FeedbackPerTypeState {
  lastShownAt: number;
  lastSubmittedAt: number;
  lastSkippedAt: number;
  lastDismissedAt: number;
  timesShownLifetime: number;
  timesShownThisSession: number;
  timesSkippedConsecutive: number;
  submittedCount: number;
  dismissedCount: number;
}

export interface FeedbackUserState {
  firstSeenAt: number;
  lastSessionAt: number;
  totalSessions: number;
  totalGenerations: number;
  totalFailedGenerations: number;
  upgradeCompletedAt: number | null;
  postUpgradeGenerationsCount: number;
}

export interface FeedbackSessionState {
  sessionId: string;
  sessionStartAt: number;
  generationsThisSession: number;
  failedGenerationsThisSession: number;
  feedbackShownThisSession: FeedbackType[];
  isReturningSession: boolean;
}

export interface FeedbackState {
  schemaVersion: number;
  user: FeedbackUserState;
  session: FeedbackSessionState;
  perType: Record<FeedbackType, FeedbackPerTypeState>;
}

const SCHEMA_VERSION = 1;

const FEEDBACK_TYPES: FeedbackType[] = [
  "STRATEGY_SIMPLE",
  "STRATEGY_DETAILED",
  "PAGE_FEEDBACK",
  "ACCOUNT_DELETION",
  "SUBSCRIPTION_CANCELLATION",
];

function makeEmptyPerType(): FeedbackPerTypeState {
  return {
    lastShownAt: 0,
    lastSubmittedAt: 0,
    lastSkippedAt: 0,
    lastDismissedAt: 0,
    timesShownLifetime: 0,
    timesShownThisSession: 0,
    timesSkippedConsecutive: 0,
    submittedCount: 0,
    dismissedCount: 0,
  };
}

export function createInitialFeedbackState(now: number): FeedbackState {
  const perType = {} as Record<FeedbackType, FeedbackPerTypeState>;
  FEEDBACK_TYPES.forEach((type) => {
    perType[type] = makeEmptyPerType();
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    user: {
      firstSeenAt: now,
      lastSessionAt: 0,
      totalSessions: 0,
      totalGenerations: 0,
      totalFailedGenerations: 0,
      upgradeCompletedAt: null,
      postUpgradeGenerationsCount: 0,
    },
    session: {
      sessionId: "",
      sessionStartAt: now,
      generationsThisSession: 0,
      failedGenerationsThisSession: 0,
      feedbackShownThisSession: [],
      isReturningSession: false,
    },
    perType,
  };
}

export interface FeedbackStateAdapter {
  load(scope: string): FeedbackState | null;
  save(scope: string, state: FeedbackState): void;
  clear(scope: string): void;
}

const STORAGE_PREFIX = "feedbackTargetingState:v1";

/**
 * Default adapter backed by `window.localStorage`. Resilient to:
 *  - SSR (no window).
 *  - Storage quota / disabled storage (try/catch).
 *  - Schema drift (versioned read with safe fallback).
 *
 * For signed-out / anonymous users the scope falls back to a per-device id
 * managed by the caller, so the same browser keeps a consistent feedback
 * cadence even before login.
 */
export const createLocalStorageFeedbackStateAdapter = (): FeedbackStateAdapter => {
  const buildKey = (scope: string) => `${STORAGE_PREFIX}:${scope}`;

  return {
    load(scope) {
      if (typeof window === "undefined") return null;
      try {
        const raw = window.localStorage.getItem(buildKey(scope));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as FeedbackState;
        if (
          !parsed ||
          typeof parsed !== "object" ||
          parsed.schemaVersion !== SCHEMA_VERSION ||
          !parsed.user ||
          !parsed.session ||
          !parsed.perType
        ) {
          return null;
        }
        FEEDBACK_TYPES.forEach((type) => {
          if (!parsed.perType[type]) {
            parsed.perType[type] = makeEmptyPerType();
          }
        });
        return parsed;
      } catch {
        return null;
      }
    },
    save(scope, state) {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(buildKey(scope), JSON.stringify(state));
      } catch {
        // Storage may be unavailable or full; degrade silently.
      }
    },
    clear(scope) {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(buildKey(scope));
      } catch {
        // ignore
      }
    },
  };
};

/**
 * In-memory adapter for tests and SSR fallbacks.
 */
export const createMemoryFeedbackStateAdapter = (): FeedbackStateAdapter => {
  const store = new Map<string, FeedbackState>();
  return {
    load(scope) {
      const found = store.get(scope);
      return found ? JSON.parse(JSON.stringify(found)) : null;
    },
    save(scope, state) {
      store.set(scope, JSON.parse(JSON.stringify(state)));
    },
    clear(scope) {
      store.delete(scope);
    },
  };
};
