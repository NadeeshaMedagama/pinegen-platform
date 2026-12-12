import { stripCompiledStatusBanner } from "../components/chat/ChatMessages";
import { hasBacktestOverview } from "../utils/messageState";
import {
  detectMarketInfo,
  extractStrategyParams,
  buildBeforeYouTradeChecks,
} from "../components/chat/StrategyWorkspacePane";

describe("Backtest Metrics and Code Cleaning Integrity", () => {
  it("stripCompiledStatusBanner cleans out compiled status headers and code blocks cleanly", () => {
    const raw = "✅ Compiled & Ready to Use\nThis Pine Script code has been successfully compiled with no errors.\n```pinescript\n//@version=6\nstrategy('My Strategy')\n```";
    const cleaned = stripCompiledStatusBanner(raw);
    expect(cleaned).toContain("//@version=6");
    expect(cleaned).toContain("strategy('My Strategy')");
    expect(cleaned).not.toContain("Compiled & Ready to Use");
    expect(cleaned).not.toContain("```");
  });

  it("handles empty or whitespace strings without error", () => {
    expect(stripCompiledStatusBanner("")).toBe("");
    expect(stripCompiledStatusBanner("   ")).toBe("");
  });

  describe("hasBacktestOverview tab visibility logic", () => {
    it("returns false for null or undefined messages", () => {
      expect(hasBacktestOverview(null)).toBe(false);
    });

    it("returns true when overview is present on a strategy", () => {
      const msg = {
        timestamp: "123",
        code: "//@version=6\nstrategy('EMA Cross')",
        overview: {
          total_pnl: "+$120.00 (+12.00%)",
          max_drawdown_value: "$40.00",
          max_drawdown_pct: "4.00%",
          total_trades: "15",
          win_rate: "60.00%",
          profit_factor: "1.8",
        },
      };
      expect(hasBacktestOverview(msg)).toBe(true);
    });

    it("returns true when zero trades overview is present on a strategy", () => {
      const msg = {
        timestamp: "123",
        code: "//@version=6\nstrategy('Strict Rules')",
        overview: {
          total_pnl: "-",
          max_drawdown_value: "-",
          max_drawdown_pct: "-",
          total_trades: "0",
          win_rate: "0.00%",
          profit_factor: "0.00",
        },
      };
      expect(hasBacktestOverview(msg)).toBe(true);
    });

    it("returns false for indicators even if overview or backtest is somehow attached", () => {
      const indicatorMsg = {
        timestamp: "123",
        code: "//@version=6\nindicator('RSI Oscillator', overlay=false)",
        overview: {
          total_pnl: "$0.00",
          max_drawdown_value: "$0.00",
          max_drawdown_pct: "0.00%",
          total_trades: "0",
          win_rate: "0.00%",
          profit_factor: "0.00",
        },
      };
      expect(hasBacktestOverview(indicatorMsg)).toBe(false);

      const studyMsg = {
        timestamp: "123",
        code: "//@version=4\nstudy('Custom Study')",
        overview: {
          total_pnl: "$0.00",
          max_drawdown_value: "$0.00",
          max_drawdown_pct: "0.00%",
          total_trades: "0",
          win_rate: "0.00%",
          profit_factor: "0.00",
        },
      };
      expect(hasBacktestOverview(studyMsg)).toBe(false);
    });

    it("returns false for compilation errors", () => {
      const msg = {
        timestamp: "123",
        compileError: true,
        code: "//@version=6\nstrategy('Broken')",
        overview: {
          total_pnl: "$0.00",
          max_drawdown_value: "$0.00",
          max_drawdown_pct: "0.00%",
          total_trades: "0",
          win_rate: "0.00%",
          profit_factor: "0.00",
        },
      };
      expect(hasBacktestOverview(msg)).toBe(false);
    });

    it("returns false when message has code but no backtest overview", () => {
      const msg = {
        timestamp: "123",
        code: "//@version=6\nstrategy('No Backtest Yet')",
      };
      expect(hasBacktestOverview(msg)).toBe(false);
    });
  });

  describe("Actual Data in Backtest Results & Before You Trade Checks", () => {
    it("detects real symbol and timeframe from user query or defaults safely", () => {
      const btc15m = detectMarketInfo(
        "Build a 15m BTC scalping strategy",
        "BTC scalp",
        "",
      );
      expect(btc15m.symbol).toBe("BTC");
      expect(btc15m.timeframe).toBe("15M");

      const eth1h = detectMarketInfo(
        "ETH trend following on 1h",
        "ETH strategy",
        "",
      );
      expect(eth1h.symbol).toBe("ETH");
      expect(eth1h.timeframe).toBe("1H");

      const defaultInfo = detectMarketInfo(
        "EMA crossover strategy",
        "New Strategy",
        "",
      );
      expect(defaultInfo.symbol).toBe("AAPL");
      expect(defaultInfo.timeframe).toBe("1D");
    });

    it("extracts real parameters and protections from Pine Script code", () => {
      const codeWithProtections = `
        //@version=6
        strategy("My Strategy", overlay=true, initial_capital=50000, default_qty_type=strategy.percent_of_equity, default_qty_value=5, commission_type=strategy.commission.percent, commission_value=0.08, slippage=2)
        if barstate.isconfirmed and ta.crossover(ta.ema(close, 9), ta.ema(close, 21))
            strategy.entry("Long", strategy.long)
            strategy.exit("Exit", "Long", stop=close * 0.98)
      `;
      const params = extractStrategyParams(codeWithProtections, false);
      expect(params.initialCapital).toBe("$50,000");
      expect(params.qtyDescription).toBe("5% per trade");
      expect(params.hasTradingCosts).toBe(true);
      expect(params.commissionText).toBe("0.08%");
      expect(params.slippageText).toBe("2 ticks");
      expect(params.hasConfirmedBar).toBe(true);
      expect(params.hasStopLoss).toBe(true);
    });

    it("detects missing stop loss and lack of trading costs", () => {
      const unprotectedCode = `
        //@version=6
        strategy("Risky", overlay=true)
        if ta.crossover(close, ta.sma(close, 20))
            strategy.entry("Long", strategy.long)
      `;
      const params = extractStrategyParams(unprotectedCode, false);
      expect(params.hasTradingCosts).toBe(false);
      expect(params.hasConfirmedBar).toBe(false);
      expect(params.hasStopLoss).toBe(false);
    });

    it("builds checks with ACTUAL backtest win rate instead of hardcoded numbers", () => {
      const marketInfo = {
        symbol: "AAPL",
        timeframe: "1D",
        dateRange: "JAN-OCT 2026",
      };
      const params = {
        initialCapital: "$10,000",
        qtyDescription: "10% per trade",
        hasTradingCosts: true,
        commissionText: "0.1%",
        slippageText: "1 tick",
        hasConfirmedBar: true,
        hasStopLoss: true,
      };

      // Test with High Win Rate (58.45%)
      const highWinOverview = {
        total_pnl: "+$4,812.50 (+48.13%)",
        max_drawdown_value: "$1,230.00",
        max_drawdown_pct: "12.30%",
        total_trades: "142",
        win_rate: "58.45%",
        profit_factor: "1.87",
      };
      const highChecks = buildBeforeYouTradeChecks(
        highWinOverview,
        params,
        marketInfo,
      );
      const winCheckHigh = highChecks.find((c) => c.id === "winrate");
      expect(winCheckHigh).toBeDefined();
      expect(winCheckHigh?.passed).toBe(true);
      expect(winCheckHigh?.title).toBe("High win rate (58.45%)");
      expect(winCheckHigh?.description).toContain("58.45%");

      // Test with Low Win Rate (23.00%)
      const lowWinOverview = {
        total_pnl: "+$210.00 (+2.10%)",
        max_drawdown_value: "$600.00",
        max_drawdown_pct: "18.50%",
        total_trades: "40",
        win_rate: "23.00%",
        profit_factor: "1.05",
      };
      const lowChecks = buildBeforeYouTradeChecks(
        lowWinOverview,
        params,
        marketInfo,
      );
      const winCheckLow = lowChecks.find((c) => c.id === "winrate");
      expect(winCheckLow).toBeDefined();
      expect(winCheckLow?.passed).toBe(false);
      expect(winCheckLow?.title).toBe("Low win rate (23.00%)");

      // Verify no hardcoded 19% appears when real win rate is different
      expect(winCheckHigh?.title).not.toContain("19%");
      expect(winCheckLow?.title).not.toContain("19%");
    });

    it("verifies accurate parsing of negative PnL and large thousands values", () => {
      // Simulate raw PnL from backend
      const rawPnl = "-$6,524 (-65.24%)";
      const match = rawPnl.match(/^([+-])?\$?([0-9,.]+)\s*(?:\(([+-]?[0-9.]+%)\))?/);
      expect(match).not.toBeNull();
      const rawNum = match![2];
      const cleanNumStr = rawNum.includes(",")
        ? rawNum.replace(/,/g, "")
        : (/\.\d{3}$/.test(rawNum) ? rawNum.replace(/\./g, "") : rawNum);
      const numVal = parseFloat(cleanNumStr);
      expect(numVal).toBe(6524);
      expect(Math.round(numVal)).toBe(6524);

      // Verify legacy dot separator is also safely parsed as 6524 rather than 6.52
      const legacyDotPnl = "-$6.524 (-65.24%)";
      const legacyMatch = legacyDotPnl.match(/^([+-])?\$?([0-9,.]+)\s*(?:\(([+-]?[0-9.]+%)\))?/);
      const legacyRawNum = legacyMatch![2];
      const legacyClean = legacyRawNum.includes(",")
        ? legacyRawNum.replace(/,/g, "")
        : (/\.\d{3}$/.test(legacyRawNum) ? legacyRawNum.replace(/\./g, "") : legacyRawNum);
      expect(parseFloat(legacyClean)).toBe(6524);
    });

    it("ensures getDeterministicStrategyPnl never fabricates fake backtest percentages", () => {
      const { getDeterministicStrategyPnl } = require("../utils/strategySubtitle");
      expect(getDeterministicStrategyPnl("MACD histogram strategy")).toEqual({
        pnl: null,
        isPositive: true,
      });
      expect(getDeterministicStrategyPnl("temp-1730000000")).toEqual({
        pnl: null,
        isPositive: true,
      });
      expect(getDeterministicStrategyPnl("bollinger bands breakout")).toEqual({
        pnl: null,
        isPositive: true,
      });
    });
  });
});
