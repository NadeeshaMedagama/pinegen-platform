import { FeedbackType } from "./types";

/**
 * Centralized feedback display rules.
 *
 * Single source of truth for:
 *  - When each feedback flow can fire.
 *  - How long to wait between displays/submissions.
 *  - How aggressive a flow can be in a single session.
 *
 * Adjust thresholds here only - the eligibility engine and React hook stay
 * unchanged when you tune behavior.
 *
 * All durations are in milliseconds.
 */

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

export interface FeedbackRule {
  /** Required identifier for this feedback flow. */
  type: FeedbackType;
  /** Lower number wins when more than one flow is eligible at the same time. */
  priority: number;
  /**
   * Earliest user lifecycle stage this flow may run.
   *  - "first_session": may show in the very first session.
   *  - "second_plus_session": only on session #2 onward.
   *  - "mature": user must reach maturity thresholds (totalSessions / totalGenerations).
   */
  earliestStage: "first_session" | "second_plus_session" | "mature";
  /** Minimum gap since this flow last displayed (across sessions). */
  cooldownAfterShownMs: number;
  /** Suppression after a SUBMIT, intentionally longer than cooldownAfterShownMs. */
  cooldownAfterSubmitMs: number;
  /** Suppression after a CLOSE/dismiss. */
  cooldownAfterDismissMs: number;
  /** Hard cap of how many times this flow may show in a single session. */
  maxPerSession: number;
  /**
   * If set, this flow may not fire in the same session after any of these flows
   * already fired in that session.
   */
  blockedBySessionFlows?: FeedbackType[];
  /** Maturity thresholds, evaluated only when earliestStage === "mature". */
  maturity?: {
    minTotalSessions: number;
    minTotalGenerations: number;
  };
}

/** Rules per feedback flow. Tune ONLY these values. */
export const FEEDBACK_RULES: Record<FeedbackType, FeedbackRule> = {
  STRATEGY_SIMPLE: {
    type: "STRATEGY_SIMPLE",
    priority: 1,
    earliestStage: "first_session",
    cooldownAfterShownMs: 24 * ONE_HOUR,
    cooldownAfterSubmitMs: 7 * ONE_DAY,
    cooldownAfterDismissMs: 24 * ONE_HOUR,
    maxPerSession: 5,
  },
  STRATEGY_DETAILED: {
    type: "STRATEGY_DETAILED",
    priority: 2,
    earliestStage: "second_plus_session",
    cooldownAfterShownMs: 5 * ONE_DAY,
    cooldownAfterSubmitMs: 14 * ONE_DAY,
    cooldownAfterDismissMs: 7 * ONE_DAY,
    maxPerSession: 1,
  },
  PAGE_FEEDBACK: {
    type: "PAGE_FEEDBACK",
    priority: 3,
    earliestStage: "mature",
    cooldownAfterShownMs: 14 * ONE_DAY,
    cooldownAfterSubmitMs: 21 * ONE_DAY,
    cooldownAfterDismissMs: 21 * ONE_DAY,
    maxPerSession: 1,
    blockedBySessionFlows: ["STRATEGY_SIMPLE", "STRATEGY_DETAILED"],
    maturity: {
      minTotalSessions: 5,
      minTotalGenerations: 25,
    },
  },
  ACCOUNT_DELETION: {
    type: "ACCOUNT_DELETION",
    priority: 0,
    earliestStage: "first_session",
    cooldownAfterShownMs: 0,
    cooldownAfterSubmitMs: 0,
    cooldownAfterDismissMs: 0,
    maxPerSession: 100,
  },
  SUBSCRIPTION_CANCELLATION: {
    type: "SUBSCRIPTION_CANCELLATION",
    priority: 0,
    earliestStage: "first_session",
    cooldownAfterShownMs: 0,
    cooldownAfterSubmitMs: 0,
    cooldownAfterDismissMs: 0,
    maxPerSession: 100,
  },
};

/**
 * Operational constants for behavioral triggers.
 * These are evaluated in the eligibility engine.
 */
export const FEEDBACK_TRIGGERS = {
  /** Show STRATEGY_SIMPLE again every N successful generations within a session. */
  strategySimpleRecurringEveryNGenerations: 4,
  /** Cap of recurring STRATEGY_SIMPLE prompts within a session (after the first show). */
  strategySimpleRecurringMaxPerSession: 5,
  /** Number of completed generations after upgrade where post-upgrade STRATEGY_SIMPLE is allowed. */
  strategySimplePostUpgradeWindow: 2,
  /** Returning-user threshold: gap since last session that activates returning logic. */
  returningUserMinGapMs: 3 * ONE_DAY,
  /** STRATEGY_DETAILED kicks in after this many generations in a session. */
  strategyDetailedGenerationsThreshold: 3,
  /** STRATEGY_DETAILED escalation after this many failures in a session. */
  strategyDetailedFailureThreshold: 2,
  /** STRATEGY_DETAILED escalation after this many consecutive STRATEGY_SIMPLE skips. */
  strategyDetailedSkipEscalationThreshold: 2,
  /** Time after upgrade where post-upgrade rules apply. */
  postUpgradeWindowMs: 30 * 24 * ONE_HOUR,
} as const;
