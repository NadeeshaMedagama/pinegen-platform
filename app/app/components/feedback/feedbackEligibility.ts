import { FEEDBACK_RULES, FEEDBACK_TRIGGERS, FeedbackRule } from "./feedback-rules";
import {
  FeedbackPerTypeState,
  FeedbackState,
  createInitialFeedbackState,
} from "./feedbackState";
import { FeedbackType } from "./types";

/**
 * Pure decision engine. No side effects, no DOM, no fetch.
 *
 * The engine consumes normalized app events plus persistent state and either:
 *  - returns the SINGLE feedback flow that should fire right now, or
 *  - returns `null` when nothing should fire.
 *
 * The same engine is used for production rules and for the eligibility tests.
 */

export type FeedbackEvent =
  | { kind: "session_started"; sessionId: string; now: number; isReturningSession?: boolean }
  | { kind: "returning_user_detected"; now: number }
  | { kind: "generation_completed"; now: number }
  | { kind: "generation_failed"; now: number }
  | { kind: "generation_stopped"; now: number }
  | { kind: "upgrade_completed"; now: number }
  | { kind: "feedback_shown"; type: FeedbackType; now: number }
  | { kind: "feedback_submitted"; type: FeedbackType; now: number }
  | { kind: "feedback_skipped"; type: FeedbackType; now: number }
  | { kind: "feedback_dismissed"; type: FeedbackType; now: number };

export interface EligibilityDecision {
  type: FeedbackType;
  reason: string;
}

const SUPPORTED_PRODUCTION_TYPES: FeedbackType[] = [
  "STRATEGY_SIMPLE",
  "STRATEGY_DETAILED",
  "PAGE_FEEDBACK",
];

/** Apply an event to a state object and return a NEW state. */
export function reduceFeedbackState(
  state: FeedbackState,
  event: FeedbackEvent,
): FeedbackState {
  const next: FeedbackState = JSON.parse(JSON.stringify(state));

  switch (event.kind) {
    case "session_started": {
      next.user.totalSessions += 1;
      next.user.lastSessionAt = event.now;
      next.session = {
        sessionId: event.sessionId,
        sessionStartAt: event.now,
        generationsThisSession: 0,
        failedGenerationsThisSession: 0,
        feedbackShownThisSession: [],
        isReturningSession: Boolean(event.isReturningSession),
      };
      SUPPORTED_PRODUCTION_TYPES.forEach((type) => {
        next.perType[type].timesShownThisSession = 0;
      });
      return next;
    }
    case "returning_user_detected": {
      next.session.isReturningSession = true;
      return next;
    }
    case "generation_completed": {
      next.user.totalGenerations += 1;
      next.session.generationsThisSession += 1;
      if (next.user.upgradeCompletedAt) {
        next.user.postUpgradeGenerationsCount += 1;
      }
      return next;
    }
    case "generation_failed": {
      next.user.totalFailedGenerations += 1;
      next.session.failedGenerationsThisSession += 1;
      return next;
    }
    case "generation_stopped": {
      // No counters incremented - stop is not a generation, but we keep it as
      // a trigger event for STRATEGY_SIMPLE friction capture.
      return next;
    }
    case "upgrade_completed": {
      next.user.upgradeCompletedAt = event.now;
      next.user.postUpgradeGenerationsCount = 0;
      return next;
    }
    case "feedback_shown": {
      const perType = next.perType[event.type];
      perType.lastShownAt = event.now;
      perType.timesShownLifetime += 1;
      perType.timesShownThisSession += 1;
      if (!next.session.feedbackShownThisSession.includes(event.type)) {
        next.session.feedbackShownThisSession.push(event.type);
      }
      return next;
    }
    case "feedback_submitted": {
      const perType = next.perType[event.type];
      perType.lastSubmittedAt = event.now;
      perType.submittedCount += 1;
      perType.timesSkippedConsecutive = 0;
      return next;
    }
    case "feedback_skipped": {
      const perType = next.perType[event.type];
      perType.lastSkippedAt = event.now;
      perType.timesSkippedConsecutive += 1;
      return next;
    }
    case "feedback_dismissed": {
      const perType = next.perType[event.type];
      perType.lastDismissedAt = event.now;
      perType.dismissedCount += 1;
      return next;
    }
    default: {
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

interface EvaluationContext {
  state: FeedbackState;
  now: number;
  /** The event that triggered evaluation, used by per-type rules. */
  trigger: FeedbackEvent;
}

interface RuleEvaluator {
  rule: FeedbackRule;
  isEligible: (ctx: EvaluationContext) => false | { reason: string };
}

function isStageEligible(rule: FeedbackRule, state: FeedbackState): boolean {
  if (rule.earliestStage === "first_session") return true;
  if (rule.earliestStage === "second_plus_session") {
    return state.user.totalSessions >= 2;
  }
  if (rule.earliestStage === "mature") {
    if (!rule.maturity) return true;
    return (
      state.user.totalSessions >= rule.maturity.minTotalSessions ||
      state.user.totalGenerations >= rule.maturity.minTotalGenerations
    );
  }
  return false;
}

function isCooldownClear(
  rule: FeedbackRule,
  perType: FeedbackPerTypeState,
  now: number,
): boolean {
  if (now - perType.lastShownAt < rule.cooldownAfterShownMs) return false;
  if (
    perType.lastSubmittedAt > 0 &&
    now - perType.lastSubmittedAt < rule.cooldownAfterSubmitMs
  ) {
    return false;
  }
  if (
    perType.lastDismissedAt > 0 &&
    now - perType.lastDismissedAt < rule.cooldownAfterDismissMs
  ) {
    return false;
  }
  return true;
}

function isSessionCapAvailable(
  rule: FeedbackRule,
  perType: FeedbackPerTypeState,
): boolean {
  return perType.timesShownThisSession < rule.maxPerSession;
}

function isSessionStackAllowed(
  rule: FeedbackRule,
  state: FeedbackState,
): boolean {
  if (!rule.blockedBySessionFlows || rule.blockedBySessionFlows.length === 0) {
    return true;
  }
  return !rule.blockedBySessionFlows.some((blocker) =>
    state.session.feedbackShownThisSession.includes(blocker),
  );
}

function passesGenericGuards(
  rule: FeedbackRule,
  ctx: EvaluationContext,
): false | true {
  const perType = ctx.state.perType[rule.type];
  if (!isStageEligible(rule, ctx.state)) return false;
  if (!isCooldownClear(rule, perType, ctx.now)) return false;
  if (!isSessionCapAvailable(rule, perType)) return false;
  if (!isSessionStackAllowed(rule, ctx.state)) return false;
  return true;
}

const strategySimpleEvaluator: RuleEvaluator = {
  rule: FEEDBACK_RULES.STRATEGY_SIMPLE,
  isEligible: (ctx) => {
    if (!passesGenericGuards(FEEDBACK_RULES.STRATEGY_SIMPLE, ctx)) return false;

    const { state, trigger } = ctx;
    const perType = state.perType.STRATEGY_SIMPLE;

    if (trigger.kind === "generation_stopped") {
      return { reason: "stop_after_cancel" };
    }

    if (trigger.kind !== "generation_completed") return false;

    // First successful generation lifetime.
    if (
      state.user.totalGenerations === 1 &&
      perType.timesShownLifetime === 0
    ) {
      return { reason: "first_lifetime_generation" };
    }

    // Post-upgrade window: first 1-2 generations after upgrade once.
    if (
      state.user.upgradeCompletedAt &&
      ctx.now - state.user.upgradeCompletedAt <
        FEEDBACK_TRIGGERS.postUpgradeWindowMs &&
      state.user.postUpgradeGenerationsCount <=
        FEEDBACK_TRIGGERS.strategySimplePostUpgradeWindow &&
      perType.timesShownLifetime === 0
    ) {
      return { reason: "post_upgrade_check" };
    }

    // Returning user: first generation back after gap.
    if (
      state.session.isReturningSession &&
      state.session.generationsThisSession === 1
    ) {
      return { reason: "returning_user_first_generation" };
    }

    // Recurring within session every N generations, capped per session.
    const cadence = FEEDBACK_TRIGGERS.strategySimpleRecurringEveryNGenerations;
    const recurringCap =
      FEEDBACK_TRIGGERS.strategySimpleRecurringMaxPerSession;
    if (
      state.session.generationsThisSession > 0 &&
      state.session.generationsThisSession % cadence === 0 &&
      perType.timesShownThisSession < recurringCap
    ) {
      return { reason: "recurring_session_check" };
    }

    return false;
  },
};

const strategyDetailedEvaluator: RuleEvaluator = {
  rule: FEEDBACK_RULES.STRATEGY_DETAILED,
  isEligible: (ctx) => {
    const detailedRule = FEEDBACK_RULES.STRATEGY_DETAILED;
    const { state, trigger } = ctx;
    const perType = state.perType.STRATEGY_DETAILED;
    const simpleSkipCount =
      state.perType.STRATEGY_SIMPLE.timesSkippedConsecutive;

    // Failure-driven escalation is the documented "first session exception".
    const isFailureEscalation =
      state.session.failedGenerationsThisSession >=
      FEEDBACK_TRIGGERS.strategyDetailedFailureThreshold;

    // Generic guards, but allow failure escalation to bypass earliestStage.
    if (!isCooldownClear(detailedRule, perType, ctx.now)) return false;
    if (!isSessionCapAvailable(detailedRule, perType)) return false;
    if (!isSessionStackAllowed(detailedRule, state)) return false;
    if (!isFailureEscalation && !isStageEligible(detailedRule, state)) {
      return false;
    }

    if (
      trigger.kind === "generation_failed" &&
      isFailureEscalation
    ) {
      return { reason: "failure_escalation" };
    }

    if (trigger.kind !== "generation_completed") return false;

    if (
      state.session.generationsThisSession >=
      FEEDBACK_TRIGGERS.strategyDetailedGenerationsThreshold
    ) {
      return { reason: "engaged_session" };
    }

    if (
      simpleSkipCount >=
      FEEDBACK_TRIGGERS.strategyDetailedSkipEscalationThreshold
    ) {
      return { reason: "skip_escalation" };
    }

    if (
      state.session.isReturningSession &&
      state.session.generationsThisSession >= 1
    ) {
      return { reason: "returning_user_detailed" };
    }

    return false;
  },
};

const pageFeedbackEvaluator: RuleEvaluator = {
  rule: FEEDBACK_RULES.PAGE_FEEDBACK,
  isEligible: (ctx) => {
    if (!passesGenericGuards(FEEDBACK_RULES.PAGE_FEEDBACK, ctx)) return false;
    if (ctx.trigger.kind !== "generation_completed") return false;
    if (ctx.state.session.generationsThisSession < 1) return false;
    return { reason: "mature_user_session_check" };
  },
};

const evaluators: RuleEvaluator[] = [
  strategySimpleEvaluator,
  strategyDetailedEvaluator,
  pageFeedbackEvaluator,
];

/**
 * Evaluate every production flow against the trigger event and return the
 * highest-priority eligible decision, or null if nothing is eligible.
 */
export function decideFeedback(
  state: FeedbackState,
  trigger: FeedbackEvent,
  now: number,
): EligibilityDecision | null {
  const ctx: EvaluationContext = { state, trigger, now };

  const eligible = evaluators
    .map((evaluator) => {
      const verdict = evaluator.isEligible(ctx);
      if (!verdict) return null;
      return {
        type: evaluator.rule.type,
        reason: verdict.reason,
        priority: evaluator.rule.priority,
      };
    })
    .filter(Boolean) as Array<{
      type: FeedbackType;
      reason: string;
      priority: number;
    }>;

  if (eligible.length === 0) return null;
  eligible.sort((a, b) => a.priority - b.priority);
  const winner = eligible[0];
  return { type: winner.type, reason: winner.reason };
}

/** Public helper for tests / scripts that want a fresh state. */
export function bootstrapFeedbackState(now: number) {
  return createInitialFeedbackState(now);
}
