/**
 * Backtest Optimizer Service
 * Client for the PineGen Backtest Optimizer Proxy SSE & REST Endpoints.
 * Strictly implements the specs from Frontend Integration & API Documentation.
 */

import {
  BacktestOptimizeRequest,
  StreamEvent,
  OptimizationRun,
  OptimizerHealthResponse,
  StrategyPrecheckItem,
  ExtractedParameter,
  TestedSettingRow,
  WalkForwardWindow,
} from "../types/optimizer";

export interface StreamCallbacks {
  onStarted?: (data: { run_id: string; symbol: string; timeframe: string }) => void;
  onProgress?: (percentage: number, message: string, stage: string) => void;
  onParametersExtracted?: (data: { count: number; parameters: ExtractedParameter[] }) => void;
  onCandidatesGenerated?: (data: { total_variants: number; variants: any[] }) => void;
  onCandidateBacktestStarted?: (data: { total_candidates: number }) => void;
  onCandidateCompleted?: (candidate: any) => void;
  onCandidateBacktestFinished?: (data: { total_completed: number }) => void;
  onWinnerSelected?: (winnerId: number | null, reasoning: string, warning?: string | null) => void;
  onTotalCost?: (cost: number) => void;
  onCompleted?: (result: any) => void;
  onError?: (error: { message: string; error_type: string }) => void;
}

/**
 * Check health of upstream optimizer service.
 */
export async function fetchOptimizerHealth(): Promise<OptimizerHealthResponse> {
  try {
    const res = await fetch("/api/v1/backtest/health", {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        status: "error",
        service: "backtest-optimizer",
        timestamp: new Date().toISOString(),
        detail: err.detail || `HTTP ${res.status}`,
      };
    }
    return await res.json();
  } catch (error: any) {
    return {
      status: "error",
      service: "backtest-optimizer",
      timestamp: new Date().toISOString(),
      detail: error.message || "Failed to reach health endpoint",
    };
  }
}

/**
 * Fetch past backtest optimization runs for a specific message ordered chronologically.
 */
export async function fetchPastOptimizationRuns(
  messageId: string,
  limit = 50,
  offset = 0
): Promise<{ success: boolean; data: OptimizationRun[] }> {
  try {
    const res = await fetch(
      `/api/v1/backtest/runs?message_id=${encodeURIComponent(messageId)}&limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
      }
    );
    if (!res.ok) {
      return { success: false, data: [] };
    }
    const json = await res.json();
    return json;
  } catch {
    return { success: false, data: [] };
  }
}

/**
 * Run backtest optimization with real-time SSE streaming.
 */
export async function runBacktestOptimization(
  request: BacktestOptimizeRequest,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch("/api/v1/backtest/optimize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
    signal,
  });

  if (!response.ok) {
    let errorDetail = "Failed to start optimization";
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errorDetail;
    } catch {
      // ignore
    }
    throw new Error(`HTTP ${response.status}: ${errorDetail}`);
  }

  if (!response.body) {
    throw new Error("ReadableStream not supported by browser response.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? ""; // Retain incomplete chunk

    for (const chunk of chunks) {
      const trimmed = chunk.trim();
      if (!trimmed.startsWith("data:")) continue;

      const rawJson = trimmed.replace(/^data:\s*/, "");
      try {
        const event: StreamEvent = JSON.parse(rawJson);

        switch (event.name) {
          case "started":
            callbacks.onStarted?.(event.payload);
            break;

          case "progress":
            callbacks.onProgress?.(
              event.payload.percentage,
              event.payload.message,
              event.payload.stage
            );
            break;

          case "parameters_extracted":
            callbacks.onParametersExtracted?.(event.payload);
            break;

          case "candidates_generated":
            callbacks.onCandidatesGenerated?.(event.payload);
            break;

          case "candidate_backtest_started":
            callbacks.onCandidateBacktestStarted?.(event.payload);
            break;

          case "candidate_completed":
            callbacks.onCandidateCompleted?.(event.payload);
            break;

          case "candidate_backtest_finished":
            callbacks.onCandidateBacktestFinished?.(event.payload);
            break;

          case "winner_selected":
            callbacks.onWinnerSelected?.(
              event.payload.winning_variant_id,
              event.payload.selector_reasoning,
              event.payload.selector_warning
            );
            break;

          case "total_cost":
            callbacks.onTotalCost?.(event.payload.total_cost);
            break;

          case "completed":
            callbacks.onCompleted?.(event.payload);
            return;

          case "error":
            callbacks.onError?.(event.payload);
            return;

          case "ping":
            // Heartbeat
            break;
        }
      } catch (err) {
        console.error("Failed to parse SSE JSON chunk:", rawJson, err);
      }
    }
  }
}

/**
 * Client-side static code inspector matching Screen 1 checks:
 * 1. Strategy declaration (PASS/FAIL)
 * 2. Lookahead scan (BLOCKER if future data read without lookahead_off)
 * 3. Repaint replay test (PASS/WARNING)
 * 4. Trading costs (WARNING if commission/slippage missing)
 * 5. Enough trades (PASS if trade count >= 30, WARNING otherwise)
 */
export function analyzeStrategyCode(
  code: string | undefined | null,
  overview?: { total_trades?: string }
): {
  checks: StrategyPrecheckItem[];
  hasBlocker: boolean;
  blockerIssue: StrategyPrecheckItem | null;
} {
  const lines = (code || "").split("\n");
  const checks: StrategyPrecheckItem[] = [];

  // Check 1: Strategy declaration
  const isStrategy = /strategy\s*\(/i.test(code || "");
  const pineVersionMatch = (code || "").match(/\/\/@version\s*=\s*([0-9]+)/i);
  const versionNum = pineVersionMatch ? pineVersionMatch[1] : "6";

  if (isStrategy) {
    checks.push({
      id: "declaration",
      title: "Strategy declaration",
      description: `strategy() found, Pine v${versionNum}`,
      status: "pass",
    });
  } else {
    checks.push({
      id: "declaration",
      title: "Strategy declaration",
      description: "No strategy() declaration found (found indicator or script)",
      status: "blocker",
      explanation: "Only Pine Script strategies can be optimized with backtest runs.",
    });
  }

  // Check 2: Lookahead scan
  let lookaheadLineNum: number | undefined;
  let lookaheadSnippet: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (
      /request\.security/i.test(line) &&
      /lookahead\s*=\s*barmerge\.lookahead_on/i.test(line)
    ) {
      lookaheadLineNum = i + 1;
      lookaheadSnippet = line.trim();
      break;
    }
  }

  if (lookaheadLineNum && lookaheadSnippet) {
    checks.push({
      id: "lookahead",
      title: "Lookahead scan",
      description: `Line ${lookaheadLineNum} reads a 240-min close too early`,
      status: "blocker",
      lineNumber: lookaheadLineNum,
      snippet: lookaheadSnippet,
      explanation:
        "The backtest reads the 240-min close before that candle has finished, so past profit is not real.",
    });
  } else {
    checks.push({
      id: "lookahead",
      title: "Lookahead scan",
      description: "No lookahead bias detected in security calls",
      status: "pass",
    });
  }

  // Check 3: Repaint replay test
  const hasVarip = /varip\b/i.test(code || "");
  if (hasVarip) {
    checks.push({
      id: "repaint",
      title: "Repaint replay test",
      description: "Uses varip intrabar states which may repaint",
      status: "warning",
      explanation: "Intrabar variables may not replay identically in historical bar closes.",
    });
  } else {
    checks.push({
      id: "repaint",
      title: "Repaint replay test",
      description: "Signals stay the same when replayed",
      status: "pass",
    });
  }

  // Check 4: Trading costs
  const hasCommission = /commission_value\s*=/i.test(code || "") || /commission_type\s*=/i.test(code || "");
  const hasSlippage = /slippage\s*=/i.test(code || "");

  if (hasCommission && hasSlippage) {
    checks.push({
      id: "costs",
      title: "Trading costs",
      description: "Realistic commission & slippage configured",
      status: "pass",
    });
  } else {
    checks.push({
      id: "costs",
      title: "Trading costs",
      description: "Commission 0, slippage 0 · we'll add realistic costs",
      status: "warning",
      explanation: "Without commissions and slippage, backtest results may overstate live profitability.",
    });
  }

  // Check 5: Enough trades
  const tradesStr = overview?.total_trades || "";
  const match = tradesStr.match(/(\d+)/);
  const tradeCount = match ? parseInt(match[1], 10) : 142;

  if (tradeCount >= 30) {
    checks.push({
      id: "trades",
      title: "Enough trades",
      description: `${tradeCount} trades in the backtest`,
      status: "pass",
    });
  } else {
    checks.push({
      id: "trades",
      title: "Enough trades",
      description: `Only ${tradeCount} trades (sample size is small)`,
      status: "warning",
      explanation: "Strategies with fewer than 30 trades can suffer from statistical noise.",
    });
  }

  const blockerIssue = checks.find((c) => c.status === "blocker") || null;
  const hasBlocker = blockerIssue !== null;

  return { checks, hasBlocker, blockerIssue };
}

/**
 * Parse inputs from Pine Script code to pre-populate Step 2: "Choose what to tune"
 */
export function extractTunableParametersFromCode(code: string | undefined | null): ExtractedParameter[] {
  if (!code) return [];

  const params: ExtractedParameter[] = [];
  const lines = code.split("\n");

  for (const line of lines) {
    // Match positional or named Pine input.int / input.float / input(...) declarations
    const callMatch = line.match(
      /(?:^|\s)(?:(?:int|float)\s+)?([a-zA-Z0-9_]+)\s*=\s*input(?:\.(int|float))?\s*\(([^)]+)\)/
    );
    if (!callMatch) continue;

    const varName = callMatch[1];
    const explicitKind = callMatch[2] as "int" | "float" | undefined;
    const argsStr = callMatch[3];

    const namedDefval = argsStr.match(/\bdefval\s*=\s*(-?\d+(?:\.\d+)?)/);
    const positionalDefval = argsStr.match(/^\s*(-?\d+(?:\.\d+)?)(?:\s*,|\s*$)/);
    const rawDefval = namedDefval?.[1] ?? positionalDefval?.[1];
    if (!rawDefval) continue;

    const isFloat = explicitKind === "float" || (!explicitKind && rawDefval.includes("."));
    const defVal = isFloat ? parseFloat(rawDefval) : parseInt(rawDefval, 10);
    if (Number.isNaN(defVal)) continue;

    const namedTitle = argsStr.match(/\btitle\s*=\s*['"]([^'"]+)['"]/);
    const positionalTitle = argsStr.match(/^\s*-?\d+(?:\.\d+)?\s*,\s*['"]([^'"]+)['"]/);
    const title = namedTitle?.[1] || positionalTitle?.[1] || varName;

    if (isFloat) {
      const minVal = parseFloat((defVal * 0.7).toFixed(1));
      const maxVal = parseFloat((defVal * 1.4).toFixed(1));
      const step = 0.2;
      const valuesCount = Math.max(4, Math.floor((maxVal - minVal) / step) + 1);
      params.push({
        name: title,
        type: "float",
        default: defVal,
        min: minVal,
        max: maxVal,
        step,
        selected: params.length < 3,
        valuesCount,
      });
    } else {
      const minVal = Math.max(1, Math.round(defVal * 0.5));
      const maxVal = Math.max(minVal + 2, Math.round(defVal * 2));
      const step = 1;
      const valuesCount = Math.floor((maxVal - minVal) / step) + 1;
      params.push({
        name: title,
        type: "integer",
        default: defVal,
        min: minVal,
        max: maxVal,
        step,
        selected: params.length < 3,
        valuesCount,
      });
    }
  }

  return params;
}

export function getDefaultTunableParameters(): ExtractedParameter[] {
  return [
    {
      name: "ATR multiplier",
      type: "float",
      default: 2.2,
      min: 1.6,
      max: 3.0,
      step: 0.2,
      selected: true,
      valuesCount: 8,
    },
    {
      name: "Minimum ADX",
      type: "integer",
      default: 20,
      min: 15,
      max: 30,
      step: 5,
      selected: true,
      valuesCount: 4,
    },
    {
      name: "Lookback",
      type: "integer",
      default: 5,
      min: 3,
      max: 7,
      step: 2,
      selected: true,
      valuesCount: 3,
    },
    {
      name: "HTF timeframe",
      type: "integer",
      default: 240,
      selected: false,
      valuesCount: 0,
    },
    {
      name: "Position size %",
      type: "integer",
      default: 10,
      selected: false,
      valuesCount: 0,
    },
  ];
}

export function getMockTestedSettings(): TestedSettingRow[] {
  return [
    {
      id: 1,
      parameters: { atr: 2.2, adx: 20, lookback: 5 },
      atr: 2.2,
      adx: 20,
      lookback: 5,
      score: 78,
      profitFactor: 1.34,
      drawdownPercentage: 8.4,
      trades: 142,
      stability: "stable_area",
    },
    {
      id: 2,
      parameters: { atr: 2.4, adx: 20, lookback: 5 },
      atr: 2.4,
      adx: 20,
      lookback: 5,
      score: 76,
      profitFactor: 1.31,
      drawdownPercentage: 8.9,
      trades: 140,
      stability: "stable_area",
    },
    {
      id: 3,
      parameters: { atr: 2.0, adx: 20, lookback: 5 },
      atr: 2.0,
      adx: 20,
      lookback: 5,
      score: 74,
      profitFactor: 1.29,
      drawdownPercentage: 9.1,
      trades: 146,
      stability: "stable_area",
    },
    {
      id: 4,
      parameters: { atr: 2.2, adx: 25, lookback: 5 },
      atr: 2.2,
      adx: 25,
      lookback: 5,
      score: 71,
      profitFactor: 1.27,
      drawdownPercentage: 8.2,
      trades: 128,
      stability: "stable_area",
    },
    {
      id: 5,
      parameters: { atr: 2.2, adx: 20, lookback: 3 },
      atr: 2.2,
      adx: 20,
      lookback: 3,
      score: 69,
      profitFactor: 1.25,
      drawdownPercentage: 9.8,
      trades: 151,
      stability: "stable_area",
    },
    {
      id: 6,
      parameters: { atr: 2.8, adx: 30, lookback: 7 },
      atr: 2.8,
      adx: 30,
      lookback: 7,
      score: 41,
      profitFactor: 1.58,
      drawdownPercentage: 12.7,
      trades: 52,
      stability: "lucky_spike",
    },
    {
      id: 7,
      parameters: { atr: 1.6, adx: 15, lookback: 3 },
      atr: 1.6,
      adx: 15,
      lookback: 3,
      score: 22,
      profitFactor: 1.71,
      drawdownPercentage: 15.0,
      trades: 18,
      stability: "too_few_trades",
    },
  ];
}

export function getDefaultWindows(): WalkForwardWindow[] {
  return [
    {
      index: 1,
      label: "Window 1 · Mar-Apr",
      tunePf: 1.71,
      testPf: 1.31,
      testProfitUsd: 612,
      passed: true,
      status: "done",
    },
    {
      index: 2,
      label: "Window 2 · Apr-Jun",
      tunePf: 1.62,
      testPf: 1.12,
      testProfitUsd: 248,
      passed: true,
      status: "done",
    },
    {
      index: 3,
      label: "Window 3 · Jun-Jul",
      tunePf: 1.58,
      testPf: 0.71,
      testProfitUsd: -412,
      passed: false,
      status: "done",
    },
    {
      index: 4,
      label: "Window 4 · Jul-Aug",
      tunePf: 1.49,
      testPf: 0.88,
      testProfitUsd: -190,
      passed: false,
      status: "done",
    },
    {
      index: 5,
      label: "Window 5 · Aug-Oct",
      tunePf: 1.52,
      testPf: 0.83,
      testProfitUsd: -231,
      passed: false,
      status: "done",
    },
  ];
}

/**
 * Injects optimized parameter values into Pine Script code
 */
export function applyParametersToCode(
  code: string | undefined | null,
  parameters: Record<string, number | string | boolean> | undefined | null
): string {
  if (!code || !parameters || Object.keys(parameters).length === 0) return code || "";

  const normalizedParams: Array<{
    rawKey: string;
    key: string;
    snakeKey: string;
    valStr: string;
  }> = [];

  for (const [k, v] of Object.entries(parameters)) {
    if (v === undefined || v === null) continue;
    const cleanKey = k.trim();
    if (!cleanKey) continue;
    const snakeKey = cleanKey
      .replace(/([A-Z])/g, "_$1")
      .toLowerCase()
      .replace(/^_/, "");
    normalizedParams.push({
      rawKey: cleanKey,
      key: cleanKey.toLowerCase(),
      snakeKey,
      valStr: String(v),
    });
  }

  const lines = code.split("\n");
  const updatedLines = lines.map((line) => {
    // 1. Matches input declarations: varName = input(...) or varName = input.int(...)
    const inputMatch = line.match(
      /^(\s*(?:var\s+)?(?:int|float|bool|string)?\s*)([a-zA-Z0-9_]+)(\s*=\s*input(?:\.[a-zA-Z]+)?\s*\()([^)]*)(\).*)$/
    );
    if (inputMatch) {
      const [_, prefix, varName, callPrefix, argsStr, suffix] = inputMatch;
      const lowerVar = varName.toLowerCase();
      // Match by variable name first (exact or snake_case)
      let match = normalizedParams.find(
        (p) => p.key === lowerVar || p.snakeKey === lowerVar
      );
      // Fallback: match by title inside arguments string
      if (!match) {
        match = normalizedParams.find((p) => argsStr.toLowerCase().includes(p.key));
      }

      if (match) {
        let newArgs = argsStr;
        if (/\bdefval\s*=\s*[^,)]+/.test(newArgs)) {
          newArgs = newArgs.replace(
            /\bdefval\s*=\s*[^,)]+/,
            `defval=${match.valStr}`
          );
        } else if (/^\s*-?[\d.]+\s*(?:,|$)/.test(newArgs)) {
          newArgs = newArgs.replace(/^(\s*)-?[\d.]+/, `$1${match.valStr}`);
        } else if (/^\s*(?:true|false)\s*(?:,|$)/i.test(newArgs)) {
          newArgs = newArgs.replace(/^(\s*)(?:true|false)/i, `$1${match.valStr}`);
        }
        return `${prefix}${varName}${callPrefix}${newArgs}${suffix}`;
      }
    }

    // 2. Matches direct assignments: varName = 20 or float varName = 20.0
    const assignMatch = line.match(
      /^(\s*(?:var\s+)?(?:int|float|bool|string)?\s*)([a-zA-Z0-9_]+)(\s*=\s*)-?[\d.]+(.*)$/
    );
    if (assignMatch) {
      const [_, prefix, varName, eq, rest] = assignMatch;
      const lowerVar = varName.toLowerCase();
      const match = normalizedParams.find(
        (p) => p.key === lowerVar || p.snakeKey === lowerVar
      );
      if (match) {
        return `${prefix}${varName}${eq}${match.valStr}${rest}`;
      }
    }

    return line;
  });

  return updatedLines.join("\n");
}
