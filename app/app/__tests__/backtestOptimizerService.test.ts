import {
  analyzeStrategyCode,
  extractTunableParametersFromCode,
  getDefaultTunableParameters,
  getDefaultWindows,
  getMockTestedSettings,
} from "../services/backtestOptimizerService";

describe("Backtest Optimizer Service & Static Code Analysis", () => {
  it("detects lookahead blocker on line 52 with lookahead_on", () => {
    const codeWithLookahead = `//@version=6
strategy("SuperTrend MTF", overlay=true)
length = input.int(14, "Length")
mult = input.float(2.0, "Multiplier")
// intermediate code
// line 52
htfClose = request.security(syminfo.tickerid, "240", close, lookahead = barmerge.lookahead_on)
`;

    const { checks, hasBlocker, blockerIssue } = analyzeStrategyCode(codeWithLookahead, {
      total_trades: "142",
    });

    expect(hasBlocker).toBe(true);
    expect(blockerIssue).not.toBeNull();
    expect(blockerIssue?.status).toBe("blocker");
    expect(blockerIssue?.id).toBe("lookahead");
    expect(blockerIssue?.snippet).toContain("lookahead = barmerge.lookahead_on");
  });

  it("passes lookahead check when no lookahead_on is present", () => {
    const safeCode = `//@version=6
strategy("SuperTrend MTF", overlay=true, commission_value=0.1, slippage=1)
length = input.int(14, "Length")
mult = input.float(2.0, "Multiplier")
htfClose = request.security(syminfo.tickerid, "240", close[1], lookahead = barmerge.lookahead_off)
`;

    const { hasBlocker, checks } = analyzeStrategyCode(safeCode, { total_trades: "142" });
    expect(hasBlocker).toBe(false);

    const lookaheadCheck = checks.find((c) => c.id === "lookahead");
    expect(lookaheadCheck?.status).toBe("pass");

    const costsCheck = checks.find((c) => c.id === "costs");
    expect(costsCheck?.status).toBe("pass");
  });

  it("extracts tunable parameters from strategy input statements", () => {
    const pineCode = `//@version=6
strategy("SuperTrend MTF", overlay=true)
atrMult = input.float(2.2, "ATR multiplier", minval=1.0, maxval=5.0)
adxThreshold = input.int(20, "Minimum ADX", minval=10, maxval=50)
lookbackLen = input.int(5, "Lookback", minval=2, maxval=20)
`;

    const params = extractTunableParametersFromCode(pineCode);
    expect(params.length).toBeGreaterThanOrEqual(3);
    expect(params.some((p) => p.name === "ATR multiplier")).toBe(true);
    expect(params.some((p) => p.name === "Minimum ADX")).toBe(true);
    expect(params.some((p) => p.name === "Lookback")).toBe(true);
  });

  it("extracts tunable parameters when using named defval= and title= arguments", () => {
    const pineCode = `//@version=6
strategy("RSI", shorttitle="RSI", overlay=false)
source = input.source(defval=close, title="Source")
int rsiLength = input.int(defval=14, title="RSI Length", minval=1)
bool enableAlert = input.bool(defval=true, title="Enable Alert")
`;

    const params = extractTunableParametersFromCode(pineCode);
    expect(params).toHaveLength(1);
    expect(params[0]).toMatchObject({
      name: "RSI Length",
      type: "integer",
      default: 14,
      min: 7,
      max: 28,
      step: 1,
      selected: true,
    });
  });

  it("provides default windows and settings for fallback / walkthrough", () => {
    const windows = getDefaultWindows();
    expect(windows).toHaveLength(5);
    expect(windows[0].label).toContain("Window 1");

    const settings = getMockTestedSettings();
    expect(settings.length).toBeGreaterThan(0);
    expect(settings[0].stability).toBe("stable_area");
  });
});
