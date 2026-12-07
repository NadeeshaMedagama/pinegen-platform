/// <reference types="jest" />

import { PINE_SCRIPT_KEYWORDS } from "../pineScriptKeywords";

describe("PINE_SCRIPT_KEYWORDS", () => {
  it("should be a Set", () => {
    expect(PINE_SCRIPT_KEYWORDS).toBeInstanceOf(Set);
  });

  it("should contain core keywords", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("strategy")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("indicator")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("study")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("library")).toBe(true);
  });

  it("should contain control flow keywords", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("if")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("else")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("for")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("while")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("switch")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("case")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("break")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("continue")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("return")).toBe(true);
  });

  it("should contain boolean and logical operators", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("true")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("false")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("na")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("null")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("and")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("or")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("not")).toBe(true);
  });

  it("should contain plotting functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("plot")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("plotshape")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("plotchar")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("plotarrow")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("fill")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("bgcolor")).toBe(true);
  });

  it("should contain data types", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("bool")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("int")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("float")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("string")).toBe(true);
  });

  it("should contain built-in variables", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("close")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("open")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("high")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("low")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("volume")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("time")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("bar_index")).toBe(true);
  });

  it("should contain technical analysis functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("ta.rsi")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("ta.ema")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("ta.sma")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("ta.macd")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("ta.atr")).toBe(true);
  });

  it("should contain array functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("array.new_float")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("array.push")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("array.pop")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("array.get")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("array.set")).toBe(true);
  });

  it("should contain math functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("math.abs")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("math.max")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("math.min")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("math.round")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("math.floor")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("math.ceil")).toBe(true);
  });

  it("should contain string functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("str.length")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("str.upper")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("str.lower")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("str.replace")).toBe(true);
  });

  it("should contain strategy functions", () => {
    expect(PINE_SCRIPT_KEYWORDS.has("strategy.entry")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("strategy.exit")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("strategy.close")).toBe(true);
    expect(PINE_SCRIPT_KEYWORDS.has("strategy.order")).toBe(true);
  });

  it("should have a reasonable number of keywords", () => {
    // Should have at least 200 keywords for Pine Script v6
    expect(PINE_SCRIPT_KEYWORDS.size).toBeGreaterThan(200);
  });

  it("should allow O(1) lookup", () => {
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      PINE_SCRIPT_KEYWORDS.has("strategy.entry");
    }
    const end = performance.now();
    // Lookup should be very fast (less than 10ms for 1000 lookups)
    expect(end - start).toBeLessThan(10);
  });
});
