import {
  FeedbackEvent,
  decideFeedback,
  reduceFeedbackState,
} from "../feedbackEligibility";
import {
  FeedbackState,
  createInitialFeedbackState,
} from "../feedbackState";

const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;

function applyEvents(
  initialState: FeedbackState,
  events: FeedbackEvent[],
): FeedbackState {
  return events.reduce(
    (state, event) => reduceFeedbackState(state, event),
    initialState,
  );
}

function bootstrapWithSession(now: number): FeedbackState {
  const initial = createInitialFeedbackState(now);
  return reduceFeedbackState(initial, {
    kind: "session_started",
    sessionId: "session-1",
    now,
    isReturningSession: false,
  });
}

describe("feedbackEligibility", () => {
  const now = 1_700_000_000_000;

  it("fires STRATEGY_SIMPLE on the first lifetime successful generation", () => {
    const state = bootstrapWithSession(now);
    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    const next = reduceFeedbackState(state, trigger);

    const decision = decideFeedback(next, trigger, now);
    expect(decision).toEqual({
      type: "STRATEGY_SIMPLE",
      reason: "first_lifetime_generation",
    });
  });

  it("does NOT re-fire STRATEGY_SIMPLE on the very next generation", () => {
    let state = bootstrapWithSession(now);
    const firstTrigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, firstTrigger);
    state = reduceFeedbackState(state, {
      kind: "feedback_shown",
      type: "STRATEGY_SIMPLE",
      now,
    });

    const secondTrigger: FeedbackEvent = {
      kind: "generation_completed",
      now: now + 1000,
    };
    state = reduceFeedbackState(state, secondTrigger);

    const decision = decideFeedback(state, secondTrigger, now + 1000);
    expect(decision).toBeNull();
  });

  it("respects STRATEGY_SIMPLE submit cooldown for 7 days", () => {
    let state = bootstrapWithSession(now);
    state = reduceFeedbackState(state, { kind: "generation_completed", now });
    state = reduceFeedbackState(state, {
      kind: "feedback_shown",
      type: "STRATEGY_SIMPLE",
      now,
    });
    state = reduceFeedbackState(state, {
      kind: "feedback_submitted",
      type: "STRATEGY_SIMPLE",
      now,
    });

    const sixDaysLater = now + 6 * ONE_DAY;
    state.session.generationsThisSession = 0;
    state.perType.STRATEGY_SIMPLE.timesShownThisSession = 0;
    const trigger: FeedbackEvent = {
      kind: "generation_completed",
      now: sixDaysLater,
    };
    state = reduceFeedbackState(state, trigger);
    expect(decideFeedback(state, trigger, sixDaysLater)).toBeNull();

    const eightDaysLater = now + 8 * ONE_DAY;
    state.session.generationsThisSession = 0;
    state.perType.STRATEGY_SIMPLE.timesShownThisSession = 0;
    const trigger2: FeedbackEvent = {
      kind: "generation_completed",
      now: eightDaysLater,
    };
    state = reduceFeedbackState(state, trigger2);
    // After 8 days the cooldown is over but the user is no longer at first
    // generation lifetime, so we expect the recurring rule to apply only at
    // the configured cadence; the next cadence hit should be eligible.
    state.session.generationsThisSession = 4;
    expect(decideFeedback(state, trigger2, eightDaysLater)).toEqual({
      type: "STRATEGY_SIMPLE",
      reason: "recurring_session_check",
    });
  });

  it("fires STRATEGY_SIMPLE recurring after every cadence hit, capped per session", () => {
    let state = bootstrapWithSession(now);
    state.user.totalGenerations = 5; // user is past first generation
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 1;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now - 2 * ONE_DAY;
    state.session.generationsThisSession = 3;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    expect(decideFeedback(state, trigger, now)).toEqual({
      type: "STRATEGY_SIMPLE",
      reason: "recurring_session_check",
    });
  });

  it("fires STRATEGY_SIMPLE on stop event for friction capture", () => {
    const state = bootstrapWithSession(now);
    const trigger: FeedbackEvent = { kind: "generation_stopped", now };
    expect(decideFeedback(state, trigger, now)).toEqual({
      type: "STRATEGY_SIMPLE",
      reason: "stop_after_cancel",
    });
  });

  it("does NOT fire STRATEGY_DETAILED in the first session without failures", () => {
    let state = bootstrapWithSession(now);
    state.session.generationsThisSession = 5;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    const decision = decideFeedback(state, trigger, now);
    // First session and no failures → STRATEGY_DETAILED is blocked, but
    // STRATEGY_SIMPLE may still fire via recurring path.
    expect(decision?.type).not.toBe("STRATEGY_DETAILED");
  });

  it("escalates to STRATEGY_DETAILED on repeated failures even in the first session", () => {
    let state = bootstrapWithSession(now);
    const fail: FeedbackEvent = { kind: "generation_failed", now };
    state = reduceFeedbackState(state, fail);
    state = reduceFeedbackState(state, fail);

    expect(decideFeedback(state, fail, now)).toEqual({
      type: "STRATEGY_DETAILED",
      reason: "failure_escalation",
    });
  });

  it("fires STRATEGY_DETAILED for engaged sessions after second-plus session", () => {
    let state = bootstrapWithSession(now);
    state = reduceFeedbackState(state, {
      kind: "session_started",
      sessionId: "session-2",
      now: now + ONE_DAY,
    });
    // Past first-lifetime lockout and outside STRATEGY_SIMPLE cooldown.
    state.user.totalGenerations = 5;
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 1;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now - 30 * ONE_DAY;
    // generationsThisSession will be 3 after increment, satisfying the
    // STRATEGY_DETAILED threshold WITHOUT hitting the STRATEGY_SIMPLE
    // cadence multiple of 4.
    state.session.generationsThisSession = 2;

    const trigger: FeedbackEvent = {
      kind: "generation_completed",
      now: now + ONE_DAY,
    };
    state = reduceFeedbackState(state, trigger);
    expect(decideFeedback(state, trigger, now + ONE_DAY)?.type).toBe(
      "STRATEGY_DETAILED",
    );
  });

  it("escalates to STRATEGY_DETAILED after repeated STRATEGY_SIMPLE skips", () => {
    let state = bootstrapWithSession(now);
    state = reduceFeedbackState(state, {
      kind: "session_started",
      sessionId: "session-2",
      now: now + ONE_DAY,
    });
    // Past first-lifetime lockout and inside STRATEGY_SIMPLE cooldown so the
    // engine only has the STRATEGY_DETAILED branch left.
    state.user.totalGenerations = 5;
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 1;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now + ONE_DAY - ONE_HOUR;
    state.perType.STRATEGY_SIMPLE.timesSkippedConsecutive = 2;
    state.session.generationsThisSession = 0;

    const trigger: FeedbackEvent = {
      kind: "generation_completed",
      now: now + ONE_DAY,
    };
    state = reduceFeedbackState(state, trigger);
    expect(decideFeedback(state, trigger, now + ONE_DAY)).toEqual({
      type: "STRATEGY_DETAILED",
      reason: "skip_escalation",
    });
  });

  it("blocks PAGE_FEEDBACK for non-mature users", () => {
    let state = bootstrapWithSession(now);
    state.session.generationsThisSession = 5;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now - 30 * ONE_DAY;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    const decision = decideFeedback(state, trigger, now);
    expect(decision?.type).not.toBe("PAGE_FEEDBACK");
  });

  it("fires PAGE_FEEDBACK only when no other flow has fired in this session", () => {
    let state = bootstrapWithSession(now);
    state.user.totalSessions = 6;
    state.user.totalGenerations = 30;
    state.session.generationsThisSession = 1;

    // No competing flow shown this session → PAGE_FEEDBACK eligible.
    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);
    expect(decideFeedback(state, trigger, now)?.type).toBe("PAGE_FEEDBACK");
  });

  it("blocks PAGE_FEEDBACK after STRATEGY_SIMPLE was shown in same session", () => {
    let state = bootstrapWithSession(now);
    state.user.totalSessions = 6;
    state.user.totalGenerations = 30;
    state.session.feedbackShownThisSession = ["STRATEGY_SIMPLE"];
    state.session.generationsThisSession = 1;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);
    expect(decideFeedback(state, trigger, now)?.type).not.toBe(
      "PAGE_FEEDBACK",
    );
  });

  it("respects PAGE_FEEDBACK 14-day display cooldown", () => {
    let state = bootstrapWithSession(now);
    state.user.totalSessions = 6;
    state.user.totalGenerations = 30;
    state.session.generationsThisSession = 1;
    state.perType.PAGE_FEEDBACK.lastShownAt = now - 5 * ONE_DAY;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    expect(decideFeedback(state, trigger, now)?.type).not.toBe(
      "PAGE_FEEDBACK",
    );
  });

  it("recognizes returning users and triggers STRATEGY_SIMPLE on first return generation", () => {
    let state = bootstrapWithSession(now);
    state.user.totalGenerations = 5;
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 1;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now - 10 * ONE_DAY;
    state.session.isReturningSession = true;
    state.session.generationsThisSession = 0;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    expect(decideFeedback(state, trigger, now)).toEqual({
      type: "STRATEGY_SIMPLE",
      reason: "returning_user_first_generation",
    });
  });

  it("fires STRATEGY_SIMPLE in post-upgrade window only once", () => {
    let state = bootstrapWithSession(now);
    state.user.upgradeCompletedAt = now - ONE_HOUR;
    state.user.postUpgradeGenerationsCount = 0;
    state.user.totalGenerations = 5;
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 0;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    expect(decideFeedback(state, trigger, now)?.reason).toBe(
      "post_upgrade_check",
    );
  });

  it("never returns more than one decision per evaluation", () => {
    let state = bootstrapWithSession(now);
    state.user.totalSessions = 6;
    state.user.totalGenerations = 30;
    state.perType.STRATEGY_SIMPLE.timesShownLifetime = 1;
    state.perType.STRATEGY_SIMPLE.lastShownAt = now - 30 * ONE_DAY;
    // After increment, generationsThisSession = 4 → STRATEGY_SIMPLE cadence
    // hits AND STRATEGY_DETAILED engagement threshold met. Priority should
    // pick STRATEGY_SIMPLE.
    state.session.generationsThisSession = 3;

    const trigger: FeedbackEvent = { kind: "generation_completed", now };
    state = reduceFeedbackState(state, trigger);

    const decision = decideFeedback(state, trigger, now);
    expect(decision).not.toBeNull();
    expect(decision?.type).toBe("STRATEGY_SIMPLE");
  });
});
