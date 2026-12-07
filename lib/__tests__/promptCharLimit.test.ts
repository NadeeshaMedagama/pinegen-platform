import {
  getPromptCharLimit,
  isPromptTooLong,
  PROMPT_CHAR_LIMIT_DEFAULT,
  PROMPT_CHAR_LIMIT_PRO,
} from "../promptCharLimit";

describe("promptCharLimit", () => {
  it("returns 10,000 for hobby, trial, free, and unknown tiers", () => {
    expect(getPromptCharLimit("hobby")).toBe(PROMPT_CHAR_LIMIT_DEFAULT);
    expect(getPromptCharLimit("trial")).toBe(PROMPT_CHAR_LIMIT_DEFAULT);
    expect(getPromptCharLimit("free")).toBe(PROMPT_CHAR_LIMIT_DEFAULT);
    expect(getPromptCharLimit()).toBe(PROMPT_CHAR_LIMIT_DEFAULT);
    expect(getPromptCharLimit("unknown")).toBe(PROMPT_CHAR_LIMIT_DEFAULT);
  });

  it("returns 50,000 for pro and higher tiers", () => {
    expect(getPromptCharLimit("pro")).toBe(PROMPT_CHAR_LIMIT_PRO);
    expect(getPromptCharLimit("business")).toBe(PROMPT_CHAR_LIMIT_PRO);
    expect(getPromptCharLimit("enterprise")).toBe(PROMPT_CHAR_LIMIT_PRO);
    expect(getPromptCharLimit("test")).toBe(PROMPT_CHAR_LIMIT_PRO);
  });

  it("is case-insensitive", () => {
    expect(getPromptCharLimit("PRO")).toBe(PROMPT_CHAR_LIMIT_PRO);
    expect(getPromptCharLimit("  Business  ")).toBe(PROMPT_CHAR_LIMIT_PRO);
  });

  it("detects prompts that exceed the tier limit", () => {
    const overHobby = "x".repeat(PROMPT_CHAR_LIMIT_DEFAULT + 1);
    const atProMax = "x".repeat(PROMPT_CHAR_LIMIT_PRO);

    expect(isPromptTooLong(overHobby, "hobby")).toBe(true);
    expect(isPromptTooLong(atProMax, "pro")).toBe(false);
    expect(isPromptTooLong(atProMax, "hobby")).toBe(true);
  });
});
