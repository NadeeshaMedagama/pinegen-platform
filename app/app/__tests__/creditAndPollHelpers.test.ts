import { getPremiumCreditStatus } from "../utils/creditHelpers";
import { parsePollData, isConsultPoll } from "../utils/pollHelpers";

describe("creditHelpers", () => {
  it("correctly identifies paid plan status and active models", () => {
    // Pro plan with credits remaining
    const proActive = getPremiumCreditStatus("pro", 50, 0, 10);
    expect(proActive.isPaidPlan).toBe(true);
    expect(proActive.hasPremiumCredits).toBe(true);
    expect(proActive.activeModel).toBe("premium");
    expect(proActive.remainingCredits).toBe(40);

    // Pro plan with credits exhausted
    const proExhausted = getPremiumCreditStatus("pro", 50, 0, 50);
    expect(proExhausted.isPaidPlan).toBe(true);
    expect(proExhausted.hasPremiumCredits).toBe(false);
    expect(proExhausted.activeModel).toBe("optimized");
    expect(proExhausted.remainingCredits).toBe(0);

    // Hobby plan
    const hobby = getPremiumCreditStatus("hobby", 5, 0, 2);
    expect(hobby.isPaidPlan).toBe(false);
    expect(hobby.isHobbyOrFree).toBe(true);
    expect(hobby.activeModel).toBe("standard");
    expect(hobby.remainingCredits).toBe(3);

    // Test plan
    const testPlan = getPremiumCreditStatus("test", 100, 0, 0);
    expect(testPlan.isTest).toBe(true);
    expect(testPlan.hasPremiumCredits).toBe(true);
  });
});

describe("pollHelpers", () => {
  it("parses valid JSON poll objects", () => {
    const raw = JSON.stringify({
      type: "poll",
      question: "Which timeframe do you want?",
      options: ["1D", "4H", "15m"],
    });
    const parsed = parsePollData(raw);
    expect(parsed).toEqual({
      question: "Which timeframe do you want?",
      options: ["1D", "4H", "15m"],
    });
    expect(isConsultPoll(raw)).toBe(true);
  });

  it("parses text with Options: block", () => {
    const text = "What indicator do you want to use?\nOptions:\n1) RSI\n2) MACD\n3) EMA";
    const parsed = parsePollData(text);
    expect(parsed?.question).toBe("What indicator do you want to use?");
    expect(parsed?.options).toEqual(["RSI", "MACD", "EMA"]);
    expect(isConsultPoll(text)).toBe(true);
  });

  it("returns null for non-poll text", () => {
    expect(parsePollData("Here is the Pine Script code")).toBeNull();
    expect(isConsultPoll("Here is the Pine Script code")).toBe(false);
  });
});
