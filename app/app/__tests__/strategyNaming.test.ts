import {
  getDisplayUserPrompt,
  isInternalPrompt,
  generateStrategyShortName,
  generateStrategyFilename,
} from "../utils/strategyNaming";

describe("strategyNaming utility tests", () => {
  describe("getDisplayUserPrompt", () => {
    it("converts indicator-to-strategy prompt to a short label", () => {
      const internalPrompt =
        "Convert the following Pine Script v6 indicator into a strategy. Preserve the existing fast and slow EMA length inputs...";
      expect(getDisplayUserPrompt(internalPrompt)).toBe(
        "Converted to a strategy",
      );
    });

    it("handles variations of convert prompt", () => {
      expect(
        getDisplayUserPrompt("Convert this indicator to strategy"),
      ).toBe("Converted to a strategy");
      expect(
        getDisplayUserPrompt("Convert Pine Script code to a strategy"),
      ).toBe("Converted to a strategy");
    });

    it("converts version restoration prompt to short label", () => {
      expect(getDisplayUserPrompt("Restore version v2")).toBe(
        "Restored version v2",
      );
    });

    it("converts loosen rules prompt to short label", () => {
      expect(
        getDisplayUserPrompt(
          "Loosen the entry rules so that the strategy can execute trades during the backtest period.",
        ),
      ).toBe("Loosen entry rules");
    });

    it("leaves normal user prompts unchanged", () => {
      const normalPrompt =
        "Buy when the 9 EMA crosses above the 21 EMA and sell when RSI is above 70";
      expect(getDisplayUserPrompt(normalPrompt)).toBe(normalPrompt);
    });
  });

  describe("isInternalPrompt", () => {
    it("identifies internal system prompts correctly", () => {
      expect(
        isInternalPrompt(
          "Convert the following Pine Script v6 indicator into a strategy.",
        ),
      ).toBe(true);
      expect(isInternalPrompt("Restore version v3")).toBe(true);
      expect(isInternalPrompt("Buy when 9 EMA crosses 21 EMA")).toBe(false);
    });
  });

  describe("generateStrategyShortName", () => {
    it("generates 9/21 EMA crossover from EMA crossover prompt", () => {
      const prompt =
        "Buy when the 9 EMA crosses above the 21 EMA and sell when RSI is above 70";
      expect(generateStrategyShortName(prompt)).toBe("9/21 EMA crossover");
    });

    it("generates short name for Bollinger Bands breakout", () => {
      expect(
        generateStrategyShortName(
          "Create a Bollinger Bands breakout strategy with 2% stop loss",
        ),
      ).toBe("Bollinger Bands breakout");
    });

    it("generates short name for internal conversion prompt", () => {
      expect(
        generateStrategyShortName(
          "Convert the following Pine Script v6 indicator into a strategy. Preserve the existing fast and slow EMA length inputs...",
        ),
      ).toBe("Converted strategy");
    });

    it("extracts short name from code if available", () => {
      const code = `//@version=6\nstrategy("EMA Crossover Strategy", overlay=true)`;
      expect(generateStrategyShortName("", code)).toBe("EMA Crossover");
    });

    it("returns 'New strategy' for empty text or 'New Chat'", () => {
      expect(generateStrategyShortName("")).toBe("New strategy");
      expect(generateStrategyShortName("New Chat")).toBe("New strategy");
      expect(generateStrategyShortName("untitled thread")).toBe("New strategy");
    });
  });

  describe("generateStrategyFilename", () => {
    it("generates ema_9_21_cross.pine for 9/21 EMA prompt", () => {
      const prompt =
        "Buy when the 9 EMA crosses above the 21 EMA and sell when RSI is above 70";
      expect(generateStrategyFilename(prompt)).toBe("ema_9_21_cross.pine");
    });

    it("generates bb_breakout.pine for Bollinger breakout", () => {
      expect(
        generateStrategyFilename("Bollinger Bands breakout strategy"),
      ).toBe("bb_breakout.pine");
    });

    it("generates converted_strategy.pine for internal conversion", () => {
      expect(
        generateStrategyFilename(
          "Convert the following Pine Script v6 indicator into a strategy.",
        ),
      ).toBe("converted_strategy.pine");
    });
  });
});
