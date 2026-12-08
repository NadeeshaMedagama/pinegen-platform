"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  FiCheck,
  FiAlertTriangle,
  FiX,
  FiArrowLeft,
  FiArrowRight,
  FiPlay,
  FiRotateCw,
  FiDownload,
  FiCopy,
  FiMessageSquare,
  FiClock,
  FiCheckCircle,
  FiTrash2,
  FiSliders,
  FiChevronDown,
  FiChevronRight,
} from "react-icons/fi";
import {
  OptimizerStep,
  OptimizationRun,
  StrategyPrecheckItem,
  ExtractedParameter,
  WalkForwardWindow,
  TestedSettingRow,
  SelectedRunRow,
} from "../../types/optimizer";
import {
  analyzeStrategyCode,
  extractTunableParametersFromCode,
  fetchPastOptimizationRuns,
  runBacktestOptimization,
  applyParametersToCode,
} from "../../services/backtestOptimizerService";
import { Chat, ChatMessage } from "../../types/chat";
import { generateStrategyShortName } from "../../utils/strategyNaming";
import { detectMarketInfo } from "../chat/StrategyWorkspacePane";
import getConfig from "../../../utils/config";

interface OptimizerWorkspaceProps {
  activeChat: Chat | null;
  selectedMessage: ChatMessage | null;
  selectedVersionNumber: number;
  threadId: string | null;
  userEmail?: string;
  activeStrategyTitle?: string;
  onRunsCountChange?: (count: number) => void;
  onSendMessageToChat?: (text: string) => void;
  onApplyVariantCode?: (code: string, label: string) => void;
  onSwitchToView?: (tab: "backtest" | "code") => void;
  userCredits?: number;
}

export const OptimizerWorkspace: React.FC<OptimizerWorkspaceProps> = ({
  activeChat,
  selectedMessage,
  selectedVersionNumber,
  threadId,
  userEmail,
  activeStrategyTitle,
  onRunsCountChange,
  onSendMessageToChat,
  onApplyVariantCode,
  onSwitchToView,
  userCredits = 10,
}) => {
  // Strategy naming helpers
  const strategyTitle = useMemo(() => {
    if (activeStrategyTitle && activeStrategyTitle !== "New strategy") {
      return activeStrategyTitle;
    }
    if (activeChat?.title && activeChat.title !== "New Chat") {
      return generateStrategyShortName(activeChat.title, selectedMessage?.code);
    }
    return generateStrategyShortName(
      selectedMessage?.query || "Strategy",
      selectedMessage?.code
    );
  }, [activeStrategyTitle, activeChat?.title, selectedMessage?.query, selectedMessage?.code]);

  const strategyPrompt = useMemo(() => {
    const raw = (selectedMessage?.query || "").trim();
    const isCode =
      /plotshape|strategy\.|indicator\(|study\(|:=\s*|close\[|\/\/|```/i.test(raw);
    if (!raw || isCode) {
      if (
        activeChat?.title &&
        activeChat.title !== "New Chat" &&
        !/plotshape|strategy\./i.test(activeChat.title)
      ) {
        return activeChat.title;
      }
      return strategyTitle;
    }
    return raw;
  }, [selectedMessage?.query, activeChat?.title, strategyTitle]);

  const strategyLineCount = useMemo(() => {
    if (!selectedMessage?.code) return 0;
    return selectedMessage.code.split("\n").filter((l) => l.trim().length > 0).length;
  }, [selectedMessage?.code]);

  const strategyPnl = useMemo(() => {
    return selectedMessage?.overview?.total_pnl || null;
  }, [selectedMessage?.overview?.total_pnl]);

  // Market info detected from strategy query/title/code
  const detectedMarket = useMemo(() => {
    return detectMarketInfo(selectedMessage?.query, activeChat?.title, selectedMessage?.code);
  }, [selectedMessage?.query, activeChat?.title, selectedMessage?.code]);

  const marketSymbol = useMemo(() => {
    const sym = (selectedMessage as any)?.marketInfo?.symbol;
    return sym || detectedMarket.symbol;
  }, [selectedMessage, detectedMarket.symbol]);

  const marketTf = useMemo(() => {
    const tf = (selectedMessage as any)?.marketInfo?.timeframe;
    return tf || detectedMarket.timeframe;
  }, [selectedMessage, detectedMarket.timeframe]);

  // Keep latest parent callback in ref so effect dependencies stay stable
  const onRunsCountChangeRef = useRef(onRunsCountChange);
  useEffect(() => {
    onRunsCountChangeRef.current = onRunsCountChange;
  }, [onRunsCountChange]);

  const loadLocalRuns = useCallback((messageId?: string): OptimizationRun[] => {
    if (!messageId || typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(`pinegen_optimizer_runs:${messageId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, []);

  const saveLocalRuns = useCallback((messageId: string | undefined, runs: OptimizationRun[]) => {
    if (!messageId || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(`pinegen_optimizer_runs:${messageId}`, JSON.stringify(runs));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // History runs list
  const [historyRuns, setHistoryRuns] = useState<OptimizationRun[]>([]);

  // Selected run state
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [activeDetailVariantId, setActiveDetailVariantId] = useState<string | number | null>(null);

  // Reset detail slide when switching runs
  useEffect(() => {
    setActiveDetailVariantId(null);
  }, [selectedRunId]);

  // Step state: "first_visit" | "check" | "setup" | "run" | "verdict" | "selected_run" | "all_settings" | "error"
  const [currentStep, setCurrentStep] = useState<OptimizerStep>("first_visit");

  // Keep parent's tab count badge in sync
  useEffect(() => {
    onRunsCountChangeRef.current?.(historyRuns.length);
  }, [historyRuns.length]);

  // Pre-check state
  const { checks: initialChecks, hasBlocker: initialHasBlocker, blockerIssue: initialBlocker } = useMemo(() => {
    return analyzeStrategyCode(selectedMessage?.code, selectedMessage?.overview);
  }, [selectedMessage?.code, selectedMessage?.overview]);

  const [prechecks, setPrechecks] = useState<StrategyPrecheckItem[]>(initialChecks);
  const [hasBlocker, setHasBlocker] = useState<boolean>(initialHasBlocker);
  const [activeBlocker, setActiveBlocker] = useState<StrategyPrecheckItem | null>(initialBlocker);

  useEffect(() => {
    setPrechecks(initialChecks);
    setHasBlocker(initialHasBlocker);
    setActiveBlocker(initialBlocker);
  }, [initialChecks, initialHasBlocker, initialBlocker]);

  // Parameters to tune in Step 2 / Setup
  const [parameters, setParameters] = useState<ExtractedParameter[]>(() =>
    extractTunableParametersFromCode(selectedMessage?.code)
  );
  useEffect(() => {
    setParameters(extractTunableParametersFromCode(selectedMessage?.code));
  }, [selectedMessage?.code]);
  const [showAllParameters, setShowAllParameters] = useState(false);
  const [bestDefinition, setBestDefinition] = useState<"most_profit" | "steadiest" | "smallest_dips" | "most_wins">("most_wins");
  const [includeTradingCosts, setIncludeTradingCosts] = useState(true);
  const [checkOnUnseenData, setCheckOnUnseenData] = useState(true);

  // Compute combinations count from selected parameters
  const estimatedCombinations = useMemo(() => {
    const selected = parameters.filter((p) => p.selected ?? true);
    if (selected.length === 0) return 0;
    return selected.reduce((acc, p) => {
      const min = p.min ?? 1;
      const max = p.max ?? min;
      const step = p.step && p.step > 0 ? p.step : 1;
      const count = Math.max(1, Math.floor((max - min) / step) + 1);
      return acc * count;
    }, 1);
  }, [parameters]);

  // Step 3 Run state
  const [runProgress, setRunProgress] = useState(0);
  const [runsCompleted, setRunsCompleted] = useState(0);
  const [totalRuns, setTotalRuns] = useState(0);
  const [runTimeLeft, setRunTimeLeft] = useState("starting...");
  const [activeWindowIndex, setActiveWindowIndex] = useState(1);
  const [runAborted, setRunAborted] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const liveVariantsRef = useRef<any[]>([]);
  const liveRunMetaRef = useRef<{
    runId?: string;
    winningVariantId?: number | null;
    selectorReasoning?: string | null;
    selectorWarning?: string | null;
    totalCostUsd?: number;
  }>({});

  // Heatmap cells (32 muted slots filled live during SSE)
  const [heatmapCells, setHeatmapCells] = useState<Array<"green" | "red" | "muted">>(() =>
    Array(32).fill("muted")
  );

  // Step 4 Verdict state
  const [windows, setWindows] = useState<WalkForwardWindow[]>([]);
  const [testedSettings, setTestedSettings] = useState<TestedSettingRow[]>([]);
  const [sortBy, setSortBy] = useState<"robust" | "pf" | "drawdown" | "trades">("robust");

  // Step 6 Error state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState(20);

  // Load past runs from server (merged with local fallback) when message_id changes
  useEffect(() => {
    const messageId = selectedMessage?.message_id;
    if (!messageId) {
      setHistoryRuns([]);
      setSelectedRunId(null);
      setCurrentStep("first_visit");
      onRunsCountChangeRef.current?.(0);
      return;
    }
    let mounted = true;

    const localRuns = loadLocalRuns(messageId);
    if (localRuns.length > 0) {
      setHistoryRuns(localRuns);
      setSelectedRunId(localRuns[0].id);
      setCurrentStep("selected_run");
      onRunsCountChangeRef.current?.(localRuns.length);
    }

    fetchPastOptimizationRuns(messageId).then((res) => {
      if (!mounted) return;
      const serverRunsRaw = res.success && Array.isArray(res.data) ? res.data : [];
      const normalizeRun = (raw: any): OptimizationRun => {
        const r: OptimizationRun = { ...raw };
        // Support snake_case fields from server API
        if (r.winningVariantId === undefined && (raw as any).winning_variant_id !== undefined) {
          r.winningVariantId = (raw as any).winning_variant_id;
        }
        if (r.selectorReasoning === undefined && (raw as any).selector_reasoning !== undefined) {
          r.selectorReasoning = (raw as any).selector_reasoning;
        }
        if (r.selectorWarning === undefined && (raw as any).selector_warning !== undefined) {
          r.selectorWarning = (raw as any).selector_warning;
        }
        if (r.totalCostUsd === undefined) {
          r.totalCostUsd = (raw as any).total_cost_usd ?? (raw as any).total_cost;
        }
        if (r.metricFocus === undefined && (raw as any).metric_focus !== undefined) {
          r.metricFocus = (raw as any).metric_focus;
        }
        if (r.verdictType === undefined && (raw as any).verdict_type !== undefined) {
          r.verdictType = (raw as any).verdict_type;
        }
        if (r.tuningPf === undefined && (raw as any).tuning_pf !== undefined) {
          r.tuningPf = (raw as any).tuning_pf;
        }
        if (r.bestProfitPct === undefined && (raw as any).best_profit_pct !== undefined) {
          r.bestProfitPct = (raw as any).best_profit_pct;
        }
        if (r.beforeProfitPct === undefined && (raw as any).before_profit_pct !== undefined) {
          r.beforeProfitPct = (raw as any).before_profit_pct;
        }
        if (r.combinationsCount === undefined && (raw as any).combinations_count !== undefined) {
          r.combinationsCount = (raw as any).combinations_count;
        }
        if (r.costsIncluded === undefined && (raw as any).costs_included !== undefined) {
          r.costsIncluded = (raw as any).costs_included;
        }
        if (r.runId === undefined && (raw as any).run_id !== undefined) {
          r.runId = (raw as any).run_id;
        }

        const variantsList = r.variants || [];
        let topVariant = variantsList.find((v: any) => String(v.id) === String(r.winningVariantId));
        if (!topVariant && r.winningVariantId !== undefined && r.winningVariantId !== null) {
          const numId = Number(r.winningVariantId);
          if (!isNaN(numId)) {
            if (numId >= 0 && numId < variantsList.length) {
              topVariant = variantsList[numId];
            } else if (numId >= 1 && (numId - 1) < variantsList.length) {
              topVariant = variantsList[numId - 1];
            }
          }
        }
        if (!topVariant && r.selectorReasoning && variantsList.length > 0) {
          const pfMatches = [
            ...r.selectorReasoning.matchAll(/\bprofit factor (?:from [0-9.]+\s+to|of|at|to)\s+([0-9]+(?:\.[0-9]+)?)/gi),
            ...r.selectorReasoning.matchAll(/\bprofit factor\s*\(\s*([0-9]+(?:\.[0-9]+)?)/gi),
            ...r.selectorReasoning.matchAll(/\b([0-9]+(?:\.[0-9]+)?)\s+profit factor\b/gi),
          ];
          for (const m of pfMatches) {
            const targetPf = parseFloat(m[1]);
            if (!isNaN(targetPf) && targetPf > 0) {
              const matched = variantsList.find((v) => {
                const pf = v.kpis?.profit_factor;
                return pf !== undefined && Math.abs(pf - targetPf) < 0.005;
              });
              if (matched) {
                topVariant = matched;
                break;
              }
            }
          }
        }
        if (!topVariant && variantsList.length > 0) {
          let bestPf = -1;
          variantsList.forEach((v) => {
            const pf = v.kpis?.profit_factor ?? 0;
            if (pf > bestPf) {
              bestPf = pf;
              topVariant = v;
            }
          });
        }
        if (!topVariant) {
          topVariant = variantsList[0];
        }

        const derivedBestProfit =
          r.bestProfitPct ??
          (topVariant?.kpis?.total_pnl_percentage !== undefined
            ? Number(topVariant.kpis.total_pnl_percentage.toFixed(1))
            : undefined);

        return {
          ...r,
          parametersSummary:
            r.parametersSummary ||
            (variantsList[0]
              ? `${Object.keys(variantsList[0].parameters || {}).slice(0, 3).join(", ")} · on v${selectedVersionNumber}`
              : `on v${selectedVersionNumber}`),
          metricFocus: r.metricFocus || (r.winningVariantId ? "Robust score" : "Optimization"),
          bestProfitPct: derivedBestProfit,
          combinationsCount: r.combinationsCount ?? variantsList.length,
          costsIncluded: r.costsIncluded ?? includeTradingCosts,
        };
      };

      const serverRuns = serverRunsRaw.map(normalizeRun);
      const seenKeys = new Set<string>();
      const merged: OptimizationRun[] = [];
      for (const r of [...serverRuns, ...localRuns.map(normalizeRun)]) {
        const key = String(r.runId || r.id || "");
        if (key && !seenKeys.has(key)) {
          seenKeys.add(key);
          merged.push(r);
        } else if (!key) {
          merged.push(r);
        }
      }

      if (merged.length > 0) {
        setHistoryRuns(merged);
        setSelectedRunId((prev) => (prev && merged.some((r) => r.id === prev) ? prev : merged[0].id));
        setCurrentStep((prev) => (prev === "run" || prev === "check" ? prev : "selected_run"));
        onRunsCountChangeRef.current?.(merged.length);
        saveLocalRuns(messageId, merged);
      } else {
        setCurrentStep((prev) => (prev === "run" || prev === "check" ? prev : "first_visit"));
        setHistoryRuns([]);
        setSelectedRunId(null);
        onRunsCountChangeRef.current?.(0);
      }
    });

    return () => {
      mounted = false;
    };
  }, [selectedMessage?.message_id, loadLocalRuns, saveLocalRuns]);

  // Current selected run object
  const activeSelectedRun = useMemo(() => {
    return historyRuns.find((r) => r.id === selectedRunId) || historyRuns[0] || null;
  }, [historyRuns, selectedRunId]);

  // Detect if the AI selector determined the baseline itself is the winner
  const isBaselineWinner = useMemo(() => {
    const rawReasoning = activeSelectedRun?.selectorReasoning || "";
    const winningId = activeSelectedRun?.winningVariantId;
    if (winningId === 0 || String(winningId) === "0" || String(winningId) === "baseline") return true;
    if (/\b(?:the )?(?:original )?baseline is (?:selected as the )?winner\b/i.test(rawReasoning)) return true;
    if (/\bnone demonstrates a (?:statistically meaningful )?(?:improvement|edge) over the baseline\b/i.test(rawReasoning)) return true;
    if (/\bkeep (?:the )?(?:original )?baseline\b/i.test(rawReasoning)) return true;
    return false;
  }, [activeSelectedRun?.selectorReasoning, activeSelectedRun?.winningVariantId]);

  // Resolve true winning variant index by KPI matching, backend winning ID, or highest profit factor
  const targetWinningIdx = useMemo(() => {
    if (isBaselineWinner) return -1;
    const variants = activeSelectedRun?.variants || [];
    if (variants.length === 0) return -1;

    const rawReasoning = activeSelectedRun?.selectorReasoning || "";

    // 1. Match by exact KPI metrics quoted in reasoning text
    if (rawReasoning) {
      // E.g. "increases profit factor from X to 1.415" or "profit factor of 1.415" or "profit factor (2.255"
      const pfMatches = [
        ...rawReasoning.matchAll(/\bprofit factor (?:from [0-9.]+\s+to|of|at|to)\s+([0-9]+(?:\.[0-9]+)?)/gi),
        ...rawReasoning.matchAll(/\bprofit factor\s*\(\s*([0-9]+(?:\.[0-9]+)?)/gi),
        ...rawReasoning.matchAll(/\b([0-9]+(?:\.[0-9]+)?)\s+profit factor\b/gi),
      ];

      for (const m of pfMatches) {
        const targetPf = parseFloat(m[1]);
        if (!isNaN(targetPf) && targetPf > 0) {
          const matchedIdx = variants.findIndex((v) => {
            const pf = v.kpis?.profit_factor;
            return pf !== undefined && Math.abs(pf - targetPf) < 0.005;
          });
          if (matchedIdx !== -1) {
            return matchedIdx;
          }
        }
      }

      // E.g. "higher total PnL (64.07% vs. 25.21%)" or "total PnL is 111.88%"
      const pnlMatches = [
        ...rawReasoning.matchAll(/\btotal PnL\s*(?:is|at|of)?\s*\(([0-9]+(?:\.[0-9]+)?)%/gi),
        ...rawReasoning.matchAll(/\btotal PnL\s*(?:is|at|of)\s*([0-9]+(?:\.[0-9]+)?)%/gi),
      ];
      for (const m of pnlMatches) {
        const targetPnl = parseFloat(m[1]);
        if (!isNaN(targetPnl) && targetPnl > 0) {
          const matchedIdx = variants.findIndex((v) => {
            const pnl = v.kpis?.total_pnl_percentage;
            return pnl !== undefined && Math.abs(pnl - targetPnl) < 0.1;
          });
          if (matchedIdx !== -1) {
            return matchedIdx;
          }
        }
      }

      // E.g. "drawdown from 5.85% to 4.23%" or "maximum equity drawdown (6.12%"
      const ddMatches = [
        ...rawReasoning.matchAll(/\bdrawdown (?:from [0-9.]+%\s+to|of|at|to)\s+([0-9]+(?:\.[0-9]+)?)%/gi),
        ...rawReasoning.matchAll(/\bdrawdown\s*\(\s*([0-9]+(?:\.[0-9]+)?)%/gi),
      ];
      for (const m of ddMatches) {
        const targetDd = parseFloat(m[1]);
        if (!isNaN(targetDd) && targetDd > 0) {
          const matchedIdx = variants.findIndex((v) => {
            const dd = Math.abs(v.kpis?.max_equity_drawdown_percentage ?? 0);
            return Math.abs(dd - targetDd) < 0.1;
          });
          if (matchedIdx !== -1) {
            return matchedIdx;
          }
        }
      }
    }

    // 2. Direct ID match against variant.id
    const winningId = activeSelectedRun?.winningVariantId;
    if (winningId !== undefined && winningId !== null) {
      const byVarId = variants.findIndex((v) => String(v.id) === String(winningId));
      if (byVarId !== -1) {
        return byVarId;
      }
      const numId = Number(winningId);
      if (!isNaN(numId)) {
        if (numId >= 1 && (numId - 1) < variants.length) {
          return numId - 1;
        }
        if (numId >= 0 && numId < variants.length) {
          return numId;
        }
      }
    }

    // 3. Fallback to candidate with highest Profit Factor
    let bestPf = -1;
    let bestPfIdx = 0;
    variants.forEach((v, idx) => {
      const pf = v.kpis?.profit_factor ?? 0;
      if (pf > bestPf) {
        bestPf = pf;
        bestPfIdx = idx;
      }
    });
    return bestPfIdx;
  }, [activeSelectedRun?.variants, activeSelectedRun?.selectorReasoning, activeSelectedRun?.winningVariantId, isBaselineWinner]);

  // Normalize reasoning text so variant numbers in text match table variant numbers 1:1
  const normalizedReasoning = useMemo(() => {
    let text = activeSelectedRun?.selectorReasoning;
    if (!text) return null;

    const variants = activeSelectedRun?.variants || [];

    // First: Normalize explicit baseline mentions
    text = text
      .replace(/\boriginal baseline\s*\(\s*Variant\s+[01]\s*\)/gi, "the original baseline")
      .replace(/\bVariant\s+0\b/gi, "the original baseline");

    // Correct excluded variants mention if present:
    // E.g. "Variants 1 and 7 were excluded because their backtest data was not captured."
    const excludedMentionRegex = /\bVariants?\s+[0-9,\s–and]+\s+(?:were|was)\s+excluded\s+because\s+(?:their\s+)?backtest\s+data\s+was\s+not\s+captured[^\.]*\.?/gi;
    if (excludedMentionRegex.test(text) && variants.length > 0) {
      const trulyExcludedIds = variants
        .map((v, i) => (!v.kpis || (v.kpis.total_trades ?? 0) === 0 || (v.kpis.profitable_trades_percentage === 0 && (v.kpis.total_pnl_percentage ?? 0) === 0) ? i + 1 : null))
        .filter((id): id is number => id !== null);

      text = text.replace(excludedMentionRegex, () => {
        if (trulyExcludedIds.length > 0) {
          const listStr = trulyExcludedIds.length === 1
            ? `Variant ${trulyExcludedIds[0]} was`
            : `Variants ${trulyExcludedIds.slice(0, -1).join(", ")}${trulyExcludedIds.length > 2 ? "," : ""} and ${trulyExcludedIds[trulyExcludedIds.length - 1]} were`;
          return `${listStr} excluded because their backtest data was not captured.`;
        }
        return "";
      });
    }

    // Map from LLM variant number -> Resolved table variant ID (1-based, or 0 for baseline)
    const resolvedMap = new Map<number, number>();

    // Baseline mapping
    if (isBaselineWinner) {
      resolvedMap.set(1, 0); // Variant 1 is baseline in LLM prompt table
    }

    // 1. Identify winner mention in text and map it directly to targetWinningIdx + 1
    const winnerMatch =
      text.match(/\bVariant\s+(\d+)\s+(?:is|best|provides|produces|demonstrates|emerges\s+as|stands\s+out\s+as)\s+(?:the\s+strongest|selected|a\s+valid|the\s+winner|chosen|best|satisfies)/i) ||
      text.match(/\b(?:so\s+|therefore,\s+)?Variant\s+(\d+)\s+(?:is\s+selected|best\s+satisfies)\b/i) ||
      text.match(/\bwinner(?:\s+is)?\s+Variant\s+(\d+)\b/i) ||
      text.match(/\bselect(?:ed|ing)?\s+Variant\s+(\d+)\b/i);

    if (winnerMatch && targetWinningIdx >= 0) {
      const winnerNum = parseInt(winnerMatch[1], 10);
      resolvedMap.set(winnerNum, targetWinningIdx + 1);
    }

    // 2. Scan every "Variant <num>" occurrence and look at surrounding text for specific KPI values
    const variantRegex = /\bVariant\s+(\d+)\b/gi;
    const matches = [...text.matchAll(variantRegex)];

    for (const m of matches) {
      const llmNum = parseInt(m[1], 10);
      if (resolvedMap.has(llmNum)) continue;

      const matchIdx = m.index ?? 0;
      // Confine snippet to current sentence / clause so it never crosses sentence boundaries into other statements
      const textBefore = text.slice(0, matchIdx);
      const beforeMatches = [...textBefore.matchAll(/(?:\.(?:\s+|$)|[;\n])/g)];
      const sentenceStart = beforeMatches.length > 0
        ? beforeMatches[beforeMatches.length - 1].index + beforeMatches[beforeMatches.length - 1][0].length
        : Math.max(0, matchIdx - 120);

      const textAfter = text.slice(matchIdx);
      const afterMatch = textAfter.match(/(?:\.(?:\s+|$)|[;\n])/);
      const sentenceEnd = afterMatch ? matchIdx + afterMatch.index : Math.min(text.length, matchIdx + 250);
      const snippet = text.slice(sentenceStart, sentenceEnd);

      const pfMatch =
        snippet.match(/\b(?:profit factor|PF)\s*(?:from\s+[0-9.]+\s+to|of|at|to|is|:)?\s*([0-9]+(?:\.[0-9]+)?)/i) ||
        snippet.match(/\b([0-9]+\.[0-9]+)\s+profit factor\b/i) ||
        snippet.match(/\bat\s+([0-9]+\.[0-9]+)\b/i);

      const ddMatch = snippet.match(
        /\b(?:drawdown|max drawdown|equity drawdown)\s*(?:from\s+[0-9.]+%\s+to|of|at|to|is|:)?\s*([0-9]+(?:\.[0-9]+)?)%/i
      );
      const tradesMatch = snippet.match(/\b(\d+)\s+trades\b/i);
      const pnlPctMatch = snippet.match(/\b(?:total PnL|net profit|PnL)(?: of| at| is)?\s*([0-9]+(?:\.[0-9]+)?)%/i);
      const pnlUsdMatch =
        snippet.match(/(?:PnL|profit|total PnL)\s*(?:is|at|of)?\s*\(\$([0-9,]+(?:\.[0-9]+)?)/i) ||
        snippet.match(/\$([0-9,]+(?:\.[0-9]+)?)/);

      const targetPf = pfMatch ? parseFloat(pfMatch[1]) : null;
      const targetDd = ddMatch ? parseFloat(ddMatch[1]) : null;
      const targetTrades = tradesMatch ? parseInt(tradesMatch[1], 10) : null;
      const targetPnlPct = pnlPctMatch ? parseFloat(pnlPctMatch[1]) : null;
      const targetPnlUsd = pnlUsdMatch ? parseFloat(pnlUsdMatch[1].replace(/,/g, "")) : null;

      if (targetPf !== null || targetDd !== null || targetTrades !== null || targetPnlPct !== null || targetPnlUsd !== null) {
        let bestScore = 0;
        let bestVariantId: number | null = null;

        variants.forEach((v, idx) => {
          let score = 0;
          const vPf = v.kpis?.profit_factor;
          const vDd = Math.abs(v.kpis?.max_equity_drawdown_percentage ?? 0);
          const vTrades = v.kpis?.total_trades;
          const vPnlPct = v.kpis?.total_pnl_percentage;
          const vPnlUsd = v.kpis?.total_pnl_usd;

          if (targetPnlUsd !== null && vPnlUsd !== undefined && Math.abs(vPnlUsd - targetPnlUsd) < 5.0) {
            score += 150;
          }
          if (targetPf !== null && vPf !== undefined && Math.abs(vPf - targetPf) < 0.005) {
            score += 100;
          }
          if (targetDd !== null && Math.abs(vDd - targetDd) < 0.2) {
            score += 50;
          }
          if (targetTrades !== null && vTrades === targetTrades) {
            score += 40;
          }
          if (targetPnlPct !== null && vPnlPct !== undefined && Math.abs(vPnlPct - targetPnlPct) < 0.5) {
            score += 30;
          }

          if (score > bestScore) {
            bestScore = score;
            bestVariantId = idx + 1;
          }
        });

        if (bestScore >= 50 && bestVariantId !== null) {
          resolvedMap.set(llmNum, bestVariantId);
        }
      }
    }

    // 3. For any remaining unmapped variants, interpolate based on the nearest mapped anchor
    const sortedAnchors = [...resolvedMap.entries()].sort((a, b) => a[0] - b[0]);
    const getResolvedId = (num: number): number | string => {
      if (resolvedMap.has(num)) {
        const val = resolvedMap.get(num)!;
        return val === 0 ? "the original baseline" : `Variant ${val}`;
      }
      if (num === 1 && isBaselineWinner) {
        return "the original baseline";
      }
      if (sortedAnchors.length > 0) {
        // Find closest anchor
        let closest = sortedAnchors[0];
        let minDiff = Math.abs(num - closest[0]);
        for (const anchor of sortedAnchors) {
          const diff = Math.abs(num - anchor[0]);
          if (diff < minDiff) {
            minDiff = diff;
            closest = anchor;
          }
        }
        const delta = num - closest[0];
        const interpolated = closest[1] + delta;
        if (interpolated >= 1 && interpolated <= variants.length) {
          return `Variant ${interpolated}`;
        }
      }
      // General offset fallback if no anchor interpolated
      const offset = isBaselineWinner ? 1 : 0;
      const fallback = num - offset;
      return fallback >= 1 ? `Variant ${fallback}` : `Variant ${num}`;
    };

    // Replace all occurrences in the text
    text = text.replace(/\bVariant\s+(\d+)\b/gi, (orig, numStr) => {
      const num = parseInt(numStr, 10);
      const res = getResolvedId(num);
      return typeof res === "string" ? res : `Variant ${res}`;
    });

    // Clean up any repeated "the" or stutter
    text = text
      .replace(/^over\s+the\s+original\s+baseline\s+is\s+selected\b/i, "The original baseline is selected")
      .replace(/^the\s+original\s+baseline\s+is\s+selected\b/i, "The original baseline is selected")
      .replace(/\bover\s+the\s+the\s+original\s+baseline\b/gi, "over the original baseline")
      .replace(/\bthe\s+the\s+the\s+original\s+baseline\b/gi, "the original baseline")
      .replace(/\bthe\s+the\s+original\s+baseline\b/gi, "the original baseline")
      .replace(/\bthe\s+the\b/gi, "the")
      .replace(/\bover\s+over\b/gi, "over")
      .trim();

    if (text.length > 0) {
      text = text.charAt(0).toUpperCase() + text.slice(1);
    }

    return text;
  }, [activeSelectedRun?.selectorReasoning, activeSelectedRun?.variants, isBaselineWinner, targetWinningIdx]);

  // Derive table rows for Selected Run from real run variants
  const selectedRunResults = useMemo<SelectedRunRow[]>(() => {
    const variants = activeSelectedRun?.variants || [];
    if (variants.length === 0) return [];

    return variants.map((v, idx) => {
      const paramParts = Object.entries(v.parameters || {})
        .slice(0, 4)
        .map(([k, val]) => `${k}=${val}`);
      const formattedParams = paramParts.join(" · ");
      const pf = v.kpis?.profit_factor ?? 0;
      const isWinner = !isBaselineWinner && idx === targetWinningIdx;
      return {
        id: idx + 1,
        variantId: v.id,
        parameters: v.parameters,
        code: v.code,
        settingsLabel: formattedParams || `Variant ${idx + 1}`,
        formattedParams,
        profitPct: Number((v.kpis?.total_pnl_percentage ?? 0).toFixed(1)),
        winRatePct: Math.round(v.kpis?.profitable_trades_percentage ?? 0),
        dipPct: -Math.abs(Number((v.kpis?.max_equity_drawdown_percentage ?? 0).toFixed(1))),
        status: pf >= 1.1 ? "holds_up" : "likely_overfit",
        isWinner,
        isApplied: isWinner && Boolean(activeSelectedRun?.isApplied),
        kpis: v.kpis,
      };
    });
  }, [activeSelectedRun, isBaselineWinner, targetWinningIdx]);

  const beforeProfitStr = useMemo(() => {
    if (activeSelectedRun?.beforeProfitPct !== undefined) {
      const val = activeSelectedRun.beforeProfitPct;
      return `${val >= 0 ? "+" : ""}${val}%`;
    }
    if (!strategyPnl) return "0%";
    const pnlMatch = strategyPnl.match(/\(([^\)]+)\)/);
    if (pnlMatch) return pnlMatch[1];
    return strategyPnl;
  }, [activeSelectedRun?.beforeProfitPct, strategyPnl]);

  const winningRow = useMemo(() => {
    if (isBaselineWinner) {
      const raw = activeSelectedRun?.selectorReasoning || "";
      const pfMatch =
        raw.match(/\b(?:baseline|it)\s*(?:has|with|having)?\s*(?:a\s+)?(?:strong\s+)?profit factor\s*(?:of|at|is|:)?\s*([0-9.]+)/i) ||
        raw.match(/\bprofit factor\s*(?:of|at|is|:)?\s*([0-9.]+)/i);
      const ddMatch = raw.match(/\bdrawdown\s+(?:at|of)?\s*([0-9.]+)%/i);

      const tradeMatches = [...raw.matchAll(/\b(\d+)\s+trades\b/gi)];
      const validTradeMatch = tradeMatches.find((m) => {
        const idx = m.index ?? 0;
        const prefix = raw.slice(Math.max(0, idx - 15), idx);
        return !/at\s+least\s*$/i.test(prefix);
      });
      const overviewTrades = selectedMessage?.overview?.total_trades
        ? parseInt(selectedMessage.overview.total_trades.replace(/[^0-9]/g, ""), 10)
        : undefined;

      const baselinePf = pfMatch ? parseFloat(pfMatch[1]) : (activeSelectedRun?.tuningPf ?? 0);
      const baselineDd = ddMatch ? -Math.abs(parseFloat(ddMatch[1])) : 0;
      const baselineTrades = validTradeMatch
        ? parseInt(validTradeMatch[1], 10)
        : (overviewTrades ?? (tradeMatches[0] ? parseInt(tradeMatches[0][1], 10) : undefined));

      let baselineProfit = activeSelectedRun?.beforeProfitPct;

      // 1. Prefer exact PnL quoted directly in selector reasoning for the baseline (e.g. "total PnL of $166,494.10" or "total PnL of 1664.9%")
      const pnlPctMatch = raw.match(/\btotal PnL\s*(?:of|at|is)?\s*([0-9.]+)%/i);
      const pnlUsdMatch = raw.match(/\btotal PnL\s*(?:of|at|is)?\s*\$([0-9,]+(?:\.[0-9]+)?)/i);
      if (pnlPctMatch) {
        baselineProfit = parseFloat(pnlPctMatch[1]);
      } else if (pnlUsdMatch) {
        const usdVal = parseFloat(pnlUsdMatch[1].replace(/,/g, ""));
        if (!isNaN(usdVal) && usdVal > 0) {
          baselineProfit = usdVal / 100;
        }
      }

      if (baselineProfit === undefined || baselineProfit === 0) {
        const parsed = parseFloat(beforeProfitStr.replace(/[+%\s()]/g, ""));
        if (!isNaN(parsed) && parsed !== 0) {
          baselineProfit = parsed;
        }
      }
      if ((baselineProfit === undefined || baselineProfit === 0) && strategyPnl) {
        const pnlMatch = strategyPnl.match(/\(([^\)]+)\)/);
        const pnlVal = pnlMatch ? pnlMatch[1] : strategyPnl;
        const num = parseFloat(pnlVal.replace(/[+%\s$()]/g, ""));
        if (!isNaN(num) && num !== 0) baselineProfit = num;
      }
      const finalProfit = baselineProfit !== undefined ? Number(baselineProfit.toFixed(1)) : 0;

      const winMatch = raw.match(/\b([0-9.]+)%\s+(?:profitable|win rate|wins)\b/i);
      const overviewWinRate = selectedMessage?.overview?.win_rate
        ? parseFloat(selectedMessage.overview.win_rate.replace(/[+%\s()]/g, ""))
        : undefined;
      const baselineWinRate = winMatch
        ? parseFloat(winMatch[1])
        : (!isNaN(overviewWinRate ?? NaN) ? overviewWinRate! : 0);

      return {
        id: 0,
        variantId: "baseline",
        settingsLabel: "Original Baseline Settings",
        formattedParams: "Current strategy settings had the best balanced performance",
        profitPct: finalProfit,
        winRatePct: baselineWinRate,
        dipPct: baselineDd,
        status: "holds_up" as const,
        isWinner: true,
        isApplied: true,
        kpis: {
          profit_factor: baselinePf,
          max_equity_drawdown_percentage: baselineDd,
          total_trades: baselineTrades ?? 0,
          total_pnl_percentage: finalProfit,
          total_pnl_usd: 0,
          max_equity_drawdown: 0,
          profitable_trades_percentage: baselineWinRate,
        },
      };
    }
    return selectedRunResults.find((r) => r.isWinner) || selectedRunResults[0] || null;
  }, [
    activeSelectedRun,
    beforeProfitStr,
    isBaselineWinner,
    selectedMessage?.overview?.total_trades,
    selectedMessage?.overview?.win_rate,
    selectedRunResults,
    strategyPnl,
  ]);

  const activeDetailVariant = useMemo(() => {
    if (activeDetailVariantId === null || activeDetailVariantId === undefined) return null;
    return selectedRunResults.find((r) => String(r.id) === String(activeDetailVariantId)) || null;
  }, [activeDetailVariantId, selectedRunResults]);

  const currentDetailIndex = useMemo(() => {
    if (!activeDetailVariant) return -1;
    return selectedRunResults.findIndex((r) => String(r.id) === String(activeDetailVariant.id));
  }, [activeDetailVariant, selectedRunResults]);

  const prevVariant = currentDetailIndex > 0 ? selectedRunResults[currentDetailIndex - 1] : null;
  const nextVariant =
    currentDetailIndex >= 0 && currentDetailIndex < selectedRunResults.length - 1
      ? selectedRunResults[currentDetailIndex + 1]
      : null;

  const resolveMessageIdFromThread = useCallback(
    async (tid: string, msg: ChatMessage | null): Promise<string | null> => {
      if (msg?.message_id) return msg.message_id;
      if (!tid || tid.startsWith("temp-")) return null;

      const pickMessageId = (serverMessages: any[]): string | null => {
        const targetCode = (msg?.code || "").trim();
        const targetQuery = (msg?.query || "").trim();

        if (targetCode) {
          for (let i = serverMessages.length - 1; i >= 0; i--) {
            const s = serverMessages[i];
            if (s?.message_id && (s.code || "").trim() === targetCode) {
              return s.message_id;
            }
          }
        }

        if (targetQuery) {
          for (let i = serverMessages.length - 1; i >= 0; i--) {
            const s = serverMessages[i];
            if (s?.message_id && (s.query || "").trim() === targetQuery && s.code) {
              return s.message_id;
            }
          }
        }

        for (let i = serverMessages.length - 1; i >= 0; i--) {
          const s = serverMessages[i];
          if (s?.message_id && s.code) {
            return s.message_id;
          }
        }
        return null;
      };

      const apiUrl = getConfig().BACKEND_URL;
      if (apiUrl && userEmail) {
        try {
          const res = await fetch(
            `${apiUrl}/thread/list?email=${encodeURIComponent(userEmail)}`
          );
          if (res.ok) {
            const data = await res.json();
            const matchedThread = Array.isArray(data?.threads)
              ? data.threads.find((t: any) => t?._id === tid || t?.threadId === tid)
              : null;
            const found = pickMessageId(matchedThread?.messages || []);
            if (found) return found;
          }
        } catch {
          // Fall back to /api/threads below
        }
      }

      try {
        const res = await fetch(`/api/threads?threadId=${encodeURIComponent(tid)}`, {
          credentials: "include",
        });
        if (!res.ok) return null;
        const data = await res.json();
        return pickMessageId(data?.thread?.messages || []);
      } catch {
        // Ignore and let caller surface error
      }
      return null;
    },
    [userEmail]
  );

  // Handlers
  const handleStartOptimization = useCallback(async () => {
    if (!threadId || threadId.startsWith("temp-") || !selectedMessage) {
      setErrorMessage("Select or generate a strategy before running optimization.");
      setCurrentStep("error");
      return;
    }

    setCurrentStep("run");
    setRunProgress(0);
    setRunsCompleted(0);
    setTotalRuns(estimatedCombinations);
    setRunTimeLeft("running...");
    setActiveWindowIndex(1);
    setRunAborted(false);
    setHeatmapCells(Array(32).fill("muted"));
    liveVariantsRef.current = [];
    liveRunMetaRef.current = {};

    const resolvedMessageId = await resolveMessageIdFromThread(threadId, selectedMessage);
    if (!resolvedMessageId) {
      setErrorMessage("Select or generate a strategy before running optimization.");
      setCurrentStep("error");
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    runBacktestOptimization(
      { thread_id: threadId, message_id: resolvedMessageId },
      {
        onStarted: (d) => {
          liveRunMetaRef.current.runId = d.run_id;
          setRunProgress(5);
        },
        onProgress: (pct, msg) => {
          setRunProgress(Math.max(5, Math.min(99, Math.round(pct))));
          if (msg) setRunTimeLeft(msg);
        },
        onParametersExtracted: (d) => {
          if (d.parameters && d.parameters.length > 0) setParameters(d.parameters);
        },
        onCandidatesGenerated: (d) => {
          if (d.total_variants) setTotalRuns(d.total_variants);
        },
        onCandidateCompleted: (c) => {
          liveVariantsRef.current.push(c);
          setRunsCompleted((prev) => prev + 1);
          setHeatmapCells((prev) => {
            const next = [...prev];
            const idx = next.findIndex((cell) => cell === "muted");
            if (idx !== -1) {
              next[idx] = (c.kpis?.profit_factor ?? 0) >= 1 ? "green" : "red";
            }
            return next;
          });
        },
        onWinnerSelected: (winnerId, reasoning, warning) => {
          liveRunMetaRef.current.selectorReasoning = reasoning;
          liveRunMetaRef.current.selectorWarning = warning;
          if (winnerId !== null && winnerId !== undefined) {
            liveRunMetaRef.current.winningVariantId = winnerId;
          }
        },
        onTotalCost: (cost) => {
          liveRunMetaRef.current.totalCostUsd = cost;
        },
        onCompleted: (summary) => {
          setRunProgress(100);
          const collected =
            liveVariantsRef.current.length > 0
              ? liveVariantsRef.current
              : Array.isArray(summary?.variants)
                ? summary.variants
                : [];
          let winningId =
            summary?.winning_variant_id ??
            summary?.winningVariantId ??
            liveRunMetaRef.current.winningVariantId ??
            null;
          const reasoning =
            summary?.selector_reasoning ??
            summary?.selectorReasoning ??
            liveRunMetaRef.current.selectorReasoning ??
            "";
          let winner = null;

          // 1. Try to match winner by exact KPI metrics quoted in selector reasoning
          if (reasoning && collected.length > 0) {
            const pfMatches = [
              ...reasoning.matchAll(/\bprofit factor (?:from [0-9.]+\s+to|of|at|to)\s+([0-9]+(?:\.[0-9]+)?)/gi),
              ...reasoning.matchAll(/\bprofit factor\s*\(\s*([0-9]+(?:\.[0-9]+)?)/gi),
              ...reasoning.matchAll(/\b([0-9]+(?:\.[0-9]+)?)\s+profit factor\b/gi),
            ];
            for (const m of pfMatches) {
              const targetPf = parseFloat(m[1]);
              if (!isNaN(targetPf) && targetPf > 0) {
                const matched = collected.find((v: any) => {
                  const pf = v.kpis?.profit_factor;
                  return pf !== undefined && Math.abs(pf - targetPf) < 0.005;
                });
                if (matched) {
                  winner = matched;
                  winningId = matched.id;
                  break;
                }
              }
            }
          }

          if (!winner && winningId !== null && winningId !== undefined) {
            winner = collected.find((v: any) => String(v.id) === String(winningId));
            if (!winner) {
              const num = Number(winningId);
              if (!isNaN(num)) {
                if (num >= 1 && (num - 1) < collected.length) winner = collected[num - 1];
                else if (num >= 0 && num < collected.length) winner = collected[num];
              }
            }
          }

          if (!winner && collected.length > 0) {
            let bestPf = -1;
            let bestCandidate = collected[0];
            collected.forEach((c: any) => {
              const pf = c.kpis?.profit_factor ?? 0;
              if (pf > bestPf) {
                bestPf = pf;
                bestCandidate = c;
              }
            });
            winner = bestCandidate;
          }
          const focusLabel =
            bestDefinition === "most_profit"
              ? "Most profit"
              : bestDefinition === "steadiest"
                ? "Steadiest"
                : bestDefinition === "smallest_dips"
                  ? "Smallest dips"
                  : "Most wins";
          const newRun: OptimizationRun = {
            id: liveRunMetaRef.current.runId || `run-${Date.now()}`,
            runId: liveRunMetaRef.current.runId,
            threadId,
            messageId: resolvedMessageId,
            iterationIndex: historyRuns.length,
            symbol: marketSymbol,
            timeframe: marketTf,
            status: "completed",
            createdAt: "Just now",
            parametersSummary:
              parameters.filter((p) => p.selected ?? true).map((p) => p.name).slice(0, 3).join(", ") +
              ` · on v${selectedVersionNumber}`,
            metricFocus: focusLabel,
            verdictType: (winner?.kpis?.profit_factor ?? 0) >= 1.1 ? "robust" : "fragile",
            tuningPf: winner?.kpis?.profit_factor,
            bestProfitPct:
              winner?.kpis?.total_pnl_percentage !== undefined
                ? Number(winner.kpis.total_pnl_percentage.toFixed(1))
                : undefined,
            combinationsCount: collected.length || totalRuns || estimatedCombinations,
            costsIncluded: includeTradingCosts,
            winningVariantId: winningId,
            selectorReasoning: summary?.selector_reasoning ?? liveRunMetaRef.current.selectorReasoning,
            selectorWarning: summary?.selector_warning ?? liveRunMetaRef.current.selectorWarning,
            totalCostUsd: summary?.total_cost_usd ?? liveRunMetaRef.current.totalCostUsd,
            variants: collected,
          };
          setHistoryRuns((prev) => {
            const next = [newRun, ...prev];
            saveLocalRuns(resolvedMessageId, next);
            return next;
          });
          setSelectedRunId(newRun.id);
          setCurrentStep("selected_run");
        },
        onError: (err) => {
          setErrorMessage(err.message || "Upstream pipeline error");
          setCurrentStep("error");
        },
      },
      controller.signal
    ).catch((err) => {
      if (err.name !== "AbortError") {
        setErrorMessage(err.message || "Can't reach the optimizer right now");
        setCurrentStep("error");
      }
    });
  }, [
    threadId,
    selectedMessage,
    resolveMessageIdFromThread,
    estimatedCombinations,
    bestDefinition,
    historyRuns.length,
    marketSymbol,
    marketTf,
    parameters,
    selectedVersionNumber,
    totalRuns,
    includeTradingCosts,
    saveLocalRuns,
  ]);

  const handleCancelRun = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setRunAborted(true);
    if (historyRuns.length > 0) {
      setCurrentStep("selected_run");
    } else {
      setCurrentStep("first_visit");
    }
  }, [historyRuns]);

  const handleFixInChat = useCallback(() => {
    if (onSendMessageToChat) {
      const issueDetails = activeBlocker?.snippet
        ? `Please fix the lookahead issue on line ${activeBlocker.lineNumber || 52}: \`${activeBlocker.snippet}\`. Do not use lookahead_on before candles close.`
        : "Please remove any lookahead bias in my strategy so that historical backtesting does not read future prices.";
      onSendMessageToChat(issueDetails);
    }
  }, [activeBlocker, onSendMessageToChat]);

  const handleMakeMoreRobustInChat = useCallback(() => {
    if (onSendMessageToChat) {
      onSendMessageToChat(
        "Make this strategy more robust to avoid overfitting across unseen walk-forward test windows. Simplify parameter rules and reduce sensitivity."
      );
    }
  }, [onSendMessageToChat]);

  const handleCopyVariant = useCallback(
    (row?: SelectedRunRow | null) => {
      const variants = activeSelectedRun?.variants || [];
      const matchedVariant =
        (row?.variantId !== undefined
          ? variants.find((v) => String(v.id) === String(row.variantId))
          : undefined) ||
        (targetWinningIdx >= 0 && targetWinningIdx < variants.length
          ? variants[targetWinningIdx]
          : undefined) ||
        variants.find((v) => String(v.id) === String(activeSelectedRun?.winningVariantId)) ||
        variants[0];

      const params = row?.parameters || matchedVariant?.parameters;
      const baseCode =
        selectedMessage?.code ||
        activeChat?.messages?.slice().reverse().find((m) => Boolean(m.code))?.code ||
        "";
      const updatedCode =
        row?.code ||
        matchedVariant?.code ||
        (params && baseCode ? applyParametersToCode(baseCode, params) : baseCode);

      const paramText =
        params && Object.keys(params).length > 0
          ? Object.entries(params)
            .map(([k, val]) => `${k} = ${val}`)
            .join(", ")
          : row?.settingsLabel || "";

      // Copy full updated script code with new parameters injected
      const textToCopy = updatedCode || paramText;
      if (textToCopy) {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(textToCopy).catch(() => {
            try {
              const el = document.createElement("textarea");
              el.value = textToCopy;
              document.body.appendChild(el);
              el.select();
              document.execCommand("copy");
              document.body.removeChild(el);
            } catch {
              // ignore
            }
          });
        } else {
          try {
            const el = document.createElement("textarea");
            el.value = textToCopy;
            document.body.appendChild(el);
            el.select();
            document.execCommand("copy");
            document.body.removeChild(el);
          } catch {
            // ignore
          }
        }
        const id = row?.id ?? "winner";
        setCopiedId(id);
        setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 2000);
      }
    },
    [activeChat?.messages, activeSelectedRun, selectedMessage?.code, targetWinningIdx]
  );

  const handleApplyVariant = useCallback(
    (row?: SelectedRunRow) => {
      const variants = activeSelectedRun?.variants || [];
      const matchedVariant =
        (row?.variantId !== undefined
          ? variants.find((v) => String(v.id) === String(row.variantId))
          : undefined) ||
        (targetWinningIdx >= 0 && targetWinningIdx < variants.length
          ? variants[targetWinningIdx]
          : undefined) ||
        variants.find((v) => String(v.id) === String(activeSelectedRun?.winningVariantId)) ||
        variants[0];

      const params = row?.parameters || matchedVariant?.parameters;
      const paramLabel =
        params && Object.keys(params).length > 0
          ? Object.entries(params)
            .map(([k, val]) => `${k} = ${val}`)
            .join(", ")
          : row?.settingsLabel || "optimized settings";

      if (activeSelectedRun) {
        const appliedId = matchedVariant?.id ?? row?.variantId;
        setHistoryRuns((prev) => {
          const next = prev.map((r) =>
            r.id === activeSelectedRun.id
              ? {
                ...r,
                isApplied: true,
                winningVariantId:
                  appliedId !== undefined ? Number(appliedId) : r.winningVariantId,
              }
              : r
          );
          if (selectedMessage?.message_id) {
            saveLocalRuns(selectedMessage.message_id, next);
          }
          return next;
        });
      }

      if (onApplyVariantCode) {
        onApplyVariantCode(
          row?.code || matchedVariant?.code || selectedMessage?.code || "",
          paramLabel
        );
      }
    },
    [activeSelectedRun, onApplyVariantCode, saveLocalRuns, selectedMessage?.code, selectedMessage?.message_id, targetWinningIdx]
  );

  const handleExportCSV = useCallback(() => {
    const headers = "Settings,Profit,WinRate,Dip,Status\n";
    const rows = selectedRunResults
      .map((r) => `${r.settingsLabel},+${r.profitPct}%,${r.winRatePct}%,${r.dipPct}%,${r.status}`)
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `optimization-results-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [selectedRunResults]);

  // Is first visit state (no runs)
  const isFirstVisit = currentStep === "first_visit";

  return (
    <div className="flex-1 flex min-w-0 h-full overflow-hidden bg-[#0a0d12] text-left select-text relative font-sans">
      {/* ========================================================================= */}
      {/* COLUMN 2: History Runs Column (Hidden if isFirstVisit or 0 runs)           */}
      {/* ========================================================================= */}
      {!isFirstVisit && historyRuns.length > 0 && (
        <div className="hidden md:flex w-[210px] xl:w-[230px] flex-shrink-0 bg-[#0c0f15] border-r border-[#181d29] flex-col h-full overflow-y-auto px-3.5 py-5 select-none">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#8e95a2] uppercase tracking-wider">
              History {historyRuns.length} runs
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedRunId(null);
              if (hasBlocker) setCurrentStep("check");
              else handleStartOptimization();
            }}
            className="w-full py-2 px-3 rounded-xl bg-[#141822] hover:bg-[#1c2230] border border-[#232a3d] text-[12px] font-semibold text-white mb-3 text-center transition-colors shadow-sm"
          >
            + New optimization
          </button>

          {/* History Run Cards List */}
          <div className="flex flex-col gap-2">
            {historyRuns.map((run, idx) => {
              const isSelected = selectedRunId === run.id;
              const runNum = run.iterationIndex !== undefined ? run.iterationIndex + 1 : historyRuns.length - idx;
              const statusColor =
                run.status === "running"
                  ? "text-[#60a5fa]"
                  : run.status === "completed" || run.status === "robust"
                    ? "text-[#22c55e]"
                    : run.status === "fragile"
                      ? "text-[#fbbf24]"
                      : "text-[#9ca3af]";

              const statusText =
                run.status === "running"
                  ? "Running"
                  : run.isApplied
                    ? "Robust · applied v2"
                    : run.status === "fragile"
                      ? "Likely overfit"
                      : run.status === "completed"
                        ? "Completed"
                        : "Not applied";

              return (
                <div

                  key={`${run.id || "run"}-${idx}`}
                  onClick={() => {
                    setSelectedRunId(run.id);
                    if (run.status === "running") setCurrentStep("run");
                    else setCurrentStep("selected_run");
                  }}
                  className={`p-3 rounded-xl cursor-pointer border transition-all text-left ${isSelected
                    ? "bg-[#162035] border-[#2563eb] shadow-[0_0_12px_rgba(37,99,235,0.2)]"
                    : "bg-[#121620] border-[#1d2331] hover:bg-[#181d2a]"
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[12.5px] font-semibold text-white">
                      #{runNum} · {run.metricFocus || "Steadiest"}
                    </span>
                    <span className="text-[11px] text-[#6b7280]">{run.createdAt}</span>
                  </div>
                  <div className="text-[11px] text-[#8e95a2] mb-1.5 truncate">
                    {run.parametersSummary || "Fast, Slow · on v1"}
                  </div>
                  <div className={`text-[11px] font-medium flex items-center justify-between ${statusColor}`}>
                    <span>{statusText}</span>
                    {run.bestProfitPct && <span>+{run.bestProfitPct}%</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* COLUMN 3: Right Main Content Panel                                        */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0a0d12]">
        {/* ===================================================================== */}
        {/* VIEW A: FIRST VISIT (No runs yet) (Image 3)                           */}
        {/* ===================================================================== */}
        {isFirstVisit && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-[640px] mx-auto select-none">
            {/* Centered blue icon */}
            <div className="w-12 h-12 rounded-2xl bg-[#162033] border border-[#2563eb]/35 text-[#60a5fa] flex items-center justify-center mb-5 shadow-lg">
              <FiSliders className="w-5 h-5" />
            </div>

            <h1 className="text-[26px] font-bold text-white tracking-tight mb-3">
              Find better settings for this strategy
            </h1>

            <p className="text-[13.5px] text-[#94a3b8] leading-relaxed max-w-[490px] mb-6">
              The optimizer tests many values for your inputs (like EMA lengths) on {marketSymbol} {marketTf} and shows which ones worked best. Every run is saved here so you can compare them later.
            </p>

            {/* Inline Step Items */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-[#94a3b8] font-medium mb-7">
              <span className="flex items-center gap-1.5">
                <span className="text-[#64748b]">①</span> Run (about 2 min)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-[#64748b]">②</span> Apply the best as a new version
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (hasBlocker) setCurrentStep("check");
                else handleStartOptimization();
              }}
              className="py-2.5 px-6 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[13.5px] font-semibold transition-colors shadow-lg mb-3"
            >
              Start first optimization
            </button>

            <div className="text-[11px] text-[#64748b]">
              Uses credits · results are past performance only
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* VIEW B: SELECTED RUN DETAILS (Image 1: Steadiest settings)            */}
        {/* ===================================================================== */}
        {!isFirstVisit && currentStep === "selected_run" && activeSelectedRun && (
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 select-text">
            <div className="max-w-[1000px] mx-auto">
              {/* Eyebrow & Status Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#717a8c] font-semibold">
                  OPTIMIZATION #{(activeSelectedRun.iterationIndex ?? 0) + 1} · ON V{selectedVersionNumber} · {marketSymbol} {marketTf}
                  {activeSelectedRun.createdAt ? ` · ${activeSelectedRun.createdAt}` : ""}
                </div>



              </div>

              {/* Title */}
              <h1 className="text-[28px] font-bold text-white tracking-tight mb-5">
                {activeSelectedRun.metricFocus || "Optimization"} settings
              </h1>

              {/* WINNER CARD (Matching Extension Design) */}
              {winningRow && (
                <div className="rounded-2xl bg-[#0f141d] border border-[#1e2a3f] p-5 mb-6 shadow-xl">
                  {/* Top Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
                    <div>
                      <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">

                        <h2 className="text-[22px] font-bold text-white tracking-tight">
                          {isBaselineWinner ? "Current Baseline is best" : `Variant ${winningRow.id} wins`}
                        </h2>

                      </div>
                      <div className="text-[12px] font-mono text-[#94a3b8]">
                        {isBaselineWinner
                          ? "Current strategy settings provided the best balanced performance"
                          : winningRow.formattedParams || winningRow.settingsLabel}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">

                      <button
                        type="button"
                        onClick={() => handleCopyVariant(winningRow)}
                        className={`py-2 px-4 rounded-xl text-white text-[12.5px] font-semibold transition-all shadow-md flex items-center gap-1.5 flex-shrink-0 ${copiedId === (winningRow?.id ?? "winner") || copiedId === "winner"
                          ? "bg-[#15803d] hover:bg-[#16a34a]"
                          : "bg-[#2563eb] hover:bg-[#1d4ed8]"
                          }`}
                      >
                        {copiedId === (winningRow?.id ?? "winner") || copiedId === "winner" ? (
                          <>
                            <FiCheck className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <FiCopy className="w-3.5 h-3.5" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 6 Metric Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-4">
                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Net Profit
                      </div>
                      <div className={`text-[19px] font-bold font-mono ${winningRow.profitPct >= 0 ? "text-[#22c55e]" : "text-[#f87171]"}`}>
                        {winningRow.profitPct >= 0 ? `+${winningRow.profitPct}%` : `${winningRow.profitPct}%`}
                      </div>
                      <div
                        className="text-[10px] text-[#64748b] whitespace-nowrap overflow-hidden text-ellipsis mt-0.5"
                        title={isBaselineWinner ? "baseline net profit" : `vs ${beforeProfitStr} before`}
                      >
                        {isBaselineWinner ? "baseline net profit" : `vs ${beforeProfitStr}`}
                      </div>
                    </div>

                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Max Drawdown
                      </div>
                      <div className="text-[19px] font-bold text-[#f87171] font-mono">
                        {winningRow.dipPct}%
                      </div>
                      <div className="text-[10px] text-[#64748b] truncate mt-0.5">drawdown</div>
                    </div>

                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Profit Factor
                      </div>
                      <div className="text-[19px] font-bold text-[#fbbf24] font-mono">
                        {(winningRow.kpis?.profit_factor ?? (activeSelectedRun.tuningPf ?? 0)).toFixed(3)}
                      </div>
                      <div className="text-[10px] text-[#64748b] truncate mt-0.5">profit factor</div>
                    </div>

                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Win Rate
                      </div>
                      <div className="text-[19px] font-bold text-white font-mono">
                        {winningRow.winRatePct}%
                      </div>
                      <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                        {winningRow.kpis?.profitable_trades_fraction || `${winningRow.winRatePct}% wins`}
                      </div>
                    </div>

                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Trades
                      </div>
                      <div className="text-[19px] font-bold text-white font-mono">
                        {winningRow.kpis?.total_trades ?? (activeSelectedRun.combinationsCount ? "100+" : "—")}
                      </div>
                      <div className="text-[10px] text-[#64748b] truncate mt-0.5">sample size</div>
                    </div>

                    <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                        Combinations
                      </div>
                      <div className="text-[19px] font-bold text-white font-mono">
                        {activeSelectedRun.combinationsCount ?? (activeSelectedRun.variants?.length || 11)}
                      </div>
                      <div className="text-[10px] text-[#64748b] truncate mt-0.5">tested</div>
                    </div>
                  </div>

                  {/* AI Selector Reasoning Callout (Matching Extension ✨) */}
                  {(normalizedReasoning || winningRow) && (
                    <div className="rounded-xl bg-[#090d14] border border-[#1a2334] p-3.5 text-[12.5px] text-[#cbd5e1] leading-relaxed flex items-start gap-2.5">

                      <p className="flex-1">
                        {normalizedReasoning ||
                          `Variant ${winningRow.id} is the strongest valid candidate. It materially improves Profit Factor versus the original baseline, demonstrates strong parameter stability, and avoids overfitting across test windows.`}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Ranked Variants Table & Slide-Over Detail View */}
              <div className="bg-[#11141b] border border-[#1d2331] rounded-2xl p-4 shadow-sm overflow-hidden relative">
                {selectedRunResults.length === 0 ? (
                  <div className="py-10 text-center text-[12.5px] text-[#8e95a2]">
                    No candidate variants recorded for this run yet.
                  </div>
                ) : (
                  <div
                    className={`flex w-[200%] transition-transform duration-300 ease-in-out items-start ${activeDetailVariantId !== null ? "-translate-x-1/2" : "translate-x-0"
                      }`}
                  >
                    {/* SLIDE 1: Ranked Variants Table */}
                    <div
                      className={`w-1/2 flex-shrink-0 pr-2 transition-opacity duration-200 ${activeDetailVariantId !== null ? "opacity-0 pointer-events-none" : "opacity-100"
                        }`}
                    >
                      <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-[12px] min-w-[500px]">
                          <thead>
                            <tr className="text-[10.5px] font-mono uppercase tracking-wider text-[#717a8c] border-b border-[#1c2230]">
                              <th className="pb-3 font-semibold">Settings</th>
                              <th className="pb-3 font-semibold text-center">Profit</th>
                              <th className="pb-3 font-semibold text-center">Win</th>
                              <th className="pb-3 font-semibold text-center">Dip</th>
                              <th className="pb-3 font-semibold text-center">Holds up?</th>
                              <th className="pb-3 font-semibold text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#181d2a]">
                            {selectedRunResults.map((row) => {
                              const isWinnerRow = row.isWinner;
                              return (
                                <tr
                                  key={row.id}
                                  onClick={() => setActiveDetailVariantId(row.id)}
                                  className={`transition-colors cursor-pointer group ${isWinnerRow
                                    ? "bg-[#162238]/60 hover:bg-[#162238]/90"
                                    : "hover:bg-white/[0.04]"
                                    }`}
                                  title={`Click to view Variant ${row.id} metrics`}
                                >
                                  <td className="py-2.5">
                                    <div className="flex flex-col">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-white text-[12.5px] group-hover:text-[#60a5fa] transition-colors">
                                          Variant {row.id}
                                        </span>


                                      </div>

                                    </div>
                                  </td>
                                  <td
                                    className={`py-2.5 text-center font-mono font-semibold ${row.profitPct >= 0 ? "text-[#22c55e]" : "text-[#f87171]"
                                      }`}
                                  >
                                    {row.profitPct >= 0 ? `+${row.profitPct}%` : `${row.profitPct}%`}
                                  </td>
                                  <td className="py-2.5 text-center font-mono text-[#cbd5e1]">
                                    {row.winRatePct}%
                                  </td>
                                  <td className="py-2.5 text-center font-mono text-[#cbd5e1]">
                                    {row.dipPct}%
                                  </td>
                                  <td className="py-2.5 text-center">
                                    <span
                                      className={`text-[11px] font-semibold flex items-center justify-center gap-1 ${row.status === "holds_up"
                                        ? "text-[#22c55e]"
                                        : "text-[#fbbf24]"
                                        }`}
                                    >
                                      {row.status === "holds_up" ? (
                                        <>
                                          <FiCheck className="w-3 h-3" /> Holds up
                                        </>
                                      ) : (
                                        <>
                                          <FiAlertTriangle className="w-3 h-3" /> Likely overfit
                                        </>
                                      )}
                                    </span>
                                  </td>
                                  <td className="py-2.5 text-right">
                                    <div
                                      className="flex items-center justify-end gap-2.5"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleCopyVariant(row)}
                                        className={`text-[11.5px] font-semibold transition-colors inline-flex items-center gap-1 ${copiedId === row.id
                                          ? "text-[#22c55e]"
                                          : "text-[#60a5fa] hover:text-[#93c5fd]"
                                          }`}
                                      >
                                        {copiedId === row.id ? (
                                          <>
                                            <FiCheck className="w-3 h-3" />
                                            <span>Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <FiCopy className="w-3 h-3" />
                                            <span>Copy</span>
                                          </>
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setActiveDetailVariantId(row.id)}
                                        className="text-[11.5px] font-semibold text-[#94a3b8] hover:text-white transition-colors inline-flex items-center gap-0.5"
                                      >
                                        <span>Details</span>
                                        <FiArrowRight className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* SLIDE 2: Variant Detail View (The same 6 Metric Cards Box) */}
                    <div
                      className={`w-1/2 flex-shrink-0 pl-2 transition-opacity duration-200 ${activeDetailVariantId !== null ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                    >
                      {activeDetailVariant ? (
                        <div>
                          {/* Top Navigation Row */}
                          <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-[#1c2230]">
                            <button
                              type="button"
                              onClick={() => setActiveDetailVariantId(null)}
                              className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#94a3b8] hover:text-white transition-colors cursor-pointer group"
                            >
                              <FiArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                              <span>Back to all variants</span>
                            </button>

                            <div className="flex items-center gap-2.5">
                              <span className="text-[11.5px] font-mono text-[#717a8c]">
                                Variant {currentDetailIndex + 1} of {selectedRunResults.length}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={!prevVariant}
                                  onClick={() => prevVariant && setActiveDetailVariantId(prevVariant.id)}
                                  className="px-2 py-1 rounded-lg bg-[#161a24] border border-[#242b3b] text-[#cbd5e1] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-[11px] font-medium"
                                >
                                  ← Prev
                                </button>
                                <button
                                  type="button"
                                  disabled={!nextVariant}
                                  onClick={() => nextVariant && setActiveDetailVariantId(nextVariant.id)}
                                  className="px-2 py-1 rounded-lg bg-[#161a24] border border-[#242b3b] text-[#cbd5e1] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed text-[11px] font-medium"
                                >
                                  Next →
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Detail Header Row: Title, Badge, Parameters, and Actions */}
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                            <div>
                              <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
                                <h3 className="text-[20px] font-bold text-white tracking-tight">
                                  Variant {activeDetailVariant.id}
                                </h3>

                              </div>
                              <div className="text-[12px] font-mono text-[#94a3b8]">
                                {activeDetailVariant.formattedParams || activeDetailVariant.settingsLabel}
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 flex-shrink-0">

                              <button
                                type="button"
                                onClick={() => handleCopyVariant(activeDetailVariant)}
                                className={`py-2 px-3.5 rounded-xl text-white text-[12px] font-semibold transition-all shadow-md flex items-center gap-1.5 ${copiedId === activeDetailVariant.id
                                  ? "bg-[#15803d] hover:bg-[#16a34a]"
                                  : "bg-[#2563eb] hover:bg-[#1d4ed8]"
                                  }`}
                              >
                                {copiedId === activeDetailVariant.id ? (
                                  <>
                                    <FiCheck className="w-3.5 h-3.5" />
                                    <span>Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <FiCopy className="w-3.5 h-3.5" />
                                    <span>Copy Code</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* 6 Metric Cards Grid (Matching User Screenshot) */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-4">
                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Net Profit
                              </div>
                              <div
                                className={`text-[19px] font-bold font-mono ${activeDetailVariant.profitPct >= 0
                                  ? "text-[#22c55e]"
                                  : "text-[#f87171]"
                                  }`}
                              >
                                {activeDetailVariant.profitPct >= 0
                                  ? `+${activeDetailVariant.profitPct}%`
                                  : `${activeDetailVariant.profitPct}%`}
                              </div>
                              <div
                                className="text-[10px] text-[#64748b] whitespace-nowrap overflow-hidden text-ellipsis mt-0.5"
                                title={`vs ${beforeProfitStr} before`}
                              >
                                vs {beforeProfitStr}
                              </div>
                            </div>

                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Max Drawdown
                              </div>
                              <div className="text-[19px] font-bold text-[#f87171] font-mono">
                                {activeDetailVariant.dipPct}%
                              </div>
                              <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                                drawdown
                              </div>
                            </div>

                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Profit Factor
                              </div>
                              <div className="text-[19px] font-bold text-[#fbbf24] font-mono">
                                {(
                                  activeDetailVariant.kpis?.profit_factor ??
                                  (activeSelectedRun.tuningPf ?? 0)
                                ).toFixed(3)}
                              </div>
                              <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                                profit factor
                              </div>
                            </div>

                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Win Rate
                              </div>
                              <div className="text-[19px] font-bold text-white font-mono">
                                {activeDetailVariant.winRatePct}%
                              </div>
                              <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                                {activeDetailVariant.kpis?.profitable_trades_fraction ||
                                  `${activeDetailVariant.winRatePct}% wins`}
                              </div>
                            </div>

                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Trades
                              </div>
                              <div className="text-[19px] font-bold text-white font-mono">
                                {activeDetailVariant.kpis?.total_trades ??
                                  (activeSelectedRun.combinationsCount ? "100+" : "—")}
                              </div>
                              <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                                sample size
                              </div>
                            </div>

                            <div className="bg-[#131924] border border-[#1e2638] rounded-xl p-3">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-1">
                                Combinations
                              </div>
                              <div className="text-[19px] font-bold text-white font-mono">
                                {activeSelectedRun.combinationsCount ??
                                  (activeSelectedRun.variants?.length || 11)}
                              </div>
                              <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                                tested
                              </div>
                            </div>
                          </div>

                          {/* Parameters Breakdown Pills */}
                          {activeDetailVariant.parameters &&
                            Object.keys(activeDetailVariant.parameters).length > 0 && (
                              <div className="mb-3 p-3 rounded-xl bg-[#0d1117] border border-[#1b2230]">
                                <div className="text-[10px] font-mono uppercase tracking-wider text-[#717a8c] mb-2 font-semibold">
                                  Parameters
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {Object.entries(activeDetailVariant.parameters).map(([k, val]) => (
                                    <div
                                      key={k}
                                      className="px-2.5 py-1 rounded-lg bg-[#141923] border border-[#232b3e] text-[11.5px] font-mono flex items-center gap-1.5"
                                    >
                                      <span className="text-[#94a3b8]">{k}:</span>
                                      <span className="text-white font-semibold">{String(val)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                          {/* Evaluation / Reasoning Callout */}
                          <div className="rounded-xl bg-[#090d14] border border-[#1a2334] p-3 text-[12px] text-[#cbd5e1] leading-relaxed flex items-start gap-2">
                            <p className="flex-1">
                              {activeDetailVariant.isWinner
                                ? normalizedReasoning ||
                                `Variant ${activeDetailVariant.id} is the strongest candidate. It materially improves Profit Factor versus the baseline, demonstrates strong parameter stability, and avoids overfitting across test windows.`
                                : activeDetailVariant.status === "holds_up"
                                  ? `Variant ${activeDetailVariant.id} demonstrates consistent performance across test windows with a ${(
                                    activeDetailVariant.kpis?.profit_factor ?? 1.1
                                  ).toFixed(3)} profit factor and ${activeDetailVariant.winRatePct}% win rate.`
                                  : `Variant ${activeDetailVariant.id} shows signs of parameter sensitivity or higher drawdown (${activeDetailVariant.dipPct}%). Review against live market conditions before trading.`}
                            </p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>


            </div>

            {/* Bottom Bar: Compare with (Left) + Duplicate / Delete (Right) */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 text-[12px]">
              <div className="flex items-center gap-2">
                {historyRuns.length > 1 && (() => {
                  const otherRun = historyRuns.find((r) => r.id !== activeSelectedRun.id);
                  if (!otherRun) return null;
                  const otherNum = (otherRun.iterationIndex ?? 0) + 1;
                  return (
                    <>
                      <span className="text-[#8e95a2]">Compare with</span>
                      <button
                        type="button"
                        onClick={() => setSelectedRunId(otherRun.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#161a24] border border-[#242b3b] text-[#cbd5e1] hover:text-white flex items-center gap-1.5 font-mono text-[11.5px]"
                      >
                        <span>#{otherNum} {otherRun.metricFocus || "Run"}</span>
                        <span className="text-[10px] text-[#6b7280]">▾</span>
                      </button>
                    </>
                  );
                })()}
              </div>

              <div className="flex items-center gap-4 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => {
                    if (hasBlocker) setCurrentStep("check");
                    else handleStartOptimization();
                  }}
                  className="text-[#94a3b8] hover:text-white transition-colors"
                >
                  Re-run optimization
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = historyRuns.filter((r) => r.id !== activeSelectedRun.id);
                    setHistoryRuns(remaining);
                    saveLocalRuns(selectedMessage?.message_id, remaining);
                    if (remaining.length === 0) {
                      setSelectedRunId(null);
                      setCurrentStep("first_visit");
                    } else {
                      setSelectedRunId(remaining[0].id);
                    }
                  }}
                  className="text-[#94a3b8] hover:text-[#f87171] transition-colors"
                >
                  Delete run
                </button>
              </div>
            </div>
          </div>

        )}

        {/* ===================================================================== */}
        {/* VIEW C: STEP 1 (CHECK) & STEP 2 (SETUP) & STEP 3 & STEP 4             */}
        {/* ===================================================================== */}
        {!isFirstVisit && currentStep !== "selected_run" && (
          <>
            {/* Stepper Header */}
            <div className="h-[54px] px-8 flex items-center justify-between border-b border-[#181d29] flex-shrink-0 select-none">
              <div className="flex items-center gap-6">
                <div
                  onClick={() => setCurrentStep("check")}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${currentStep === "check"
                      ? "bg-[#2563eb] text-white"
                      : !hasBlocker
                        ? "bg-[#15803d] text-white"
                        : "bg-[#1e2330] text-[#8e95a2]"
                      }`}
                  >
                    {!hasBlocker && currentStep !== "check" ? <FiCheck className="w-3 h-3" /> : "1"}
                  </div>
                  <span
                    className={`text-[12.5px] font-medium ${currentStep === "check" ? "text-white font-semibold" : "text-[#8e95a2] group-hover:text-white"
                      }`}
                  >
                    Check
                  </span>
                </div>
                <div className="w-6 h-[1px] bg-[#222838]" />

                <div
                  onClick={() => setCurrentStep("run")}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${currentStep === "run"
                      ? "bg-[#2563eb] text-white"
                      : currentStep === "verdict"
                        ? "bg-[#15803d] text-white"
                        : "bg-[#1e2330] text-[#8e95a2]"
                      }`}
                  >
                    {currentStep === "verdict" ? <FiCheck className="w-3 h-3" /> : "2"}
                  </div>
                  <span
                    className={`text-[12.5px] font-medium ${currentStep === "run" ? "text-white font-semibold" : "text-[#8e95a2] group-hover:text-white"
                      }`}
                  >
                    Run
                  </span>
                </div>
                <div className="w-6 h-[1px] bg-[#222838]" />

                <div
                  onClick={() => setCurrentStep("verdict")}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${currentStep === "verdict"
                      ? "bg-[#2563eb] text-white"
                      : "bg-[#1e2330] text-[#8e95a2]"
                      }`}
                  >
                    3
                  </div>
                  <span
                    className={`text-[12.5px] font-medium ${currentStep === "verdict" ? "text-white font-semibold" : "text-[#8e95a2] group-hover:text-white"
                      }`}
                  >
                    Verdict
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-view Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 select-text flex flex-col">
              {/* STEP 1: CHECK */}
              {currentStep === "check" && (
                <div className="max-w-[1000px] mx-auto">
                  <div className="mb-6">
                    <h1 className="text-[26px] font-bold text-white tracking-tight mb-1.5">
                      Checking your strategy first
                    </h1>
                    <p className="text-[13.5px] text-[#8e95a2]">
                      Optimizing a strategy with hidden problems gives settings that won&apos;t work live.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-6 flex flex-col gap-2.5">
                      {prechecks.map((check) => {
                        const isPass = check.status === "pass";
                        const isBlocker = check.status === "blocker";
                        return (
                          <div
                            key={check.id}
                            className={`p-3.5 rounded-xl border flex items-center justify-between transition-colors ${isBlocker
                              ? "bg-[#181418] border-[#381f2b]"
                              : isPass
                                ? "bg-[#11141b] border-[#1d2331]"
                                : "bg-[#16171a] border-[#29261f]"
                              }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold ${isPass
                                  ? "bg-[#15803d]/20 text-[#22c55e]"
                                  : isBlocker
                                    ? "bg-[#b91c1c]/20 text-[#f87171]"
                                    : "bg-[#b45309]/20 text-[#fbbf24]"
                                  }`}
                              >
                                {isPass ? <FiCheck className="w-3 h-3" /> : "!"}
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-white truncate">{check.title}</div>
                                <div className="text-[11.5px] text-[#8e95a2] truncate">{check.description}</div>
                              </div>
                            </div>
                            <div
                              className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded flex-shrink-0 ${isPass ? "text-[#22c55e]" : isBlocker ? "text-[#f87171]" : "text-[#fbbf24]"
                                }`}
                            >
                              {isPass ? "PASS" : isBlocker ? "BLOCKER" : "WARNING"}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="lg:col-span-6">
                      {hasBlocker && activeBlocker ? (
                        <div className="rounded-2xl bg-[#1c1417] border border-[#4a1d28] p-5 shadow-lg flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-[13px] font-bold text-[#f87171]">
                                Fix 1 issue before optimizing
                              </span>
                              <span className="text-[12px] font-mono text-[#f87171]">
                                Line {activeBlocker.lineNumber || 52}
                              </span>
                            </div>
                            <h3 className="text-[15px] font-semibold text-white mb-3">
                              It looks into the future (lookahead)
                            </h3>
                            <div className="rounded-lg bg-[#0e0c0f] border border-[#3b1720] p-3 font-mono text-[11.5px] text-[#fca5a5] mb-3 overflow-x-auto select-all">
                              {activeBlocker.snippet ||
                                "htfClose = request.security(syminfo.tickerid, tf2, close, lookahead = barmerge.lookahead_on)"}
                            </div>
                            <p className="text-[12.5px] text-[#cbd5e1] leading-relaxed mb-5">
                              {activeBlocker.explanation ||
                                "The backtest reads the 240-min close before that candle has finished, so past profit is not real."}
                            </p>
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-3">
                              <button
                                type="button"
                                onClick={handleFixInChat}
                                className="flex-1 py-2 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[12.5px] font-semibold transition-colors shadow-sm text-center"
                              >
                                Fix it in chat
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setHasBlocker(false);
                                handleStartOptimization();
                              }}
                              className="text-[11.5px] text-[#8e95a2] hover:text-[#cbd5e1] hover:underline transition-colors block text-left"
                            >
                              Continue anyway · results will be marked Unverified
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl bg-[#11171f] border border-[#1f2937] p-5 shadow-lg flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-[#22c55e] font-bold text-[13px] mb-2">
                              <FiCheckCircle className="w-4 h-4" />
                              <span>All strategy checks passed</span>
                            </div>
                            <p className="text-[12.5px] text-[#9ca3af] leading-relaxed mb-4">
                              No lookahead bias, repainting, or critical structural issues found. Your code is ready for walk-forward parameter tuning.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleStartOptimization}
                            className="py-2.5 px-4 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[13px] font-semibold transition-colors"
                          >
                            Start optimization
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}



              {/* STEP 3: RUN (Walk-forward progress) */}
              {currentStep === "run" && (
                <div className="max-w-[1000px] mx-auto">
                  <div className="mb-6">
                    <h1 className="text-[26px] font-bold text-white tracking-tight mb-1.5">
                      Running optimization
                    </h1>
                    <p className="text-[13.5px] text-[#8e95a2]">
                      Testing parameter combinations on {marketSymbol} {marketTf}.
                    </p>
                  </div>

                  <div className="mb-8">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-[34px] font-extrabold text-white tracking-tight">{runProgress}%</span>
                      <span className="text-[12.5px] font-mono text-[#8e95a2]">
                        {runsCompleted} of {totalRuns || estimatedCombinations} runs · {runTimeLeft}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#181d29] overflow-hidden">
                      <div
                        className="h-full bg-[#2563eb] rounded-full transition-all duration-300"
                        style={{ width: `${runProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                    <div className="lg:col-span-7 bg-[#11141b] border border-[#1d2331] rounded-2xl p-5 shadow-sm">
                      <div className="text-[12.5px] font-semibold text-white mb-4">
                        Profit factor · filling in live
                      </div>
                      <div className="grid grid-cols-8 gap-1.5 mb-3">
                        {heatmapCells.map((type, i) => (
                          <div
                            key={i}
                            className={`h-7 rounded transition-all duration-200 ${type === "green"
                              ? "bg-[#22c55e]/80 border border-[#22c55e]"
                              : type === "red"
                                ? "bg-[#ef4444]/70 border border-[#ef4444]"
                                : "bg-[#181d29] border border-[#222838]"
                              }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#6b7280]">
                        <span>{parameters[0]?.name || "Parameter 1"}</span>
                        <span>{parameters[1]?.name || "Parameter 2"}</span>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#11141b] border border-[#1d2331] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                      <div className="flex flex-col gap-3.5">
                        {windows.length === 0 ? (
                          <div className="py-6 text-[12.5px] text-[#8e95a2]">
                            Evaluating parameter candidates across historical data...
                          </div>
                        ) : (
                          windows.map((win) => (
                            <div key={win.index} className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${win.passed
                                    ? "bg-[#15803d] text-white"
                                    : "border border-[#262e42] text-[#8e95a2]"
                                    }`}
                                >
                                  {win.passed ? <FiCheck className="w-3 h-3" /> : win.index}
                                </span>
                                <span className="text-[13px] font-semibold text-white">
                                  {win.label}
                                </span>
                              </div>
                              <span className="text-[12px] font-mono text-[#cbd5e1]">
                                test PF {win.testPf.toFixed(2)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-start">
                    <button
                      type="button"
                      onClick={handleCancelRun}
                      className="py-2 px-4 rounded-xl bg-[#141822] hover:bg-[#1c2230] border border-[#232a3d] text-[12.5px] font-medium text-[#cbd5e1] hover:text-white transition-colors"
                    >
                      Cancel run
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: VERDICT */}
              {currentStep === "verdict" && activeSelectedRun && (
                <div className="max-w-[1000px] mx-auto">
                  <div className="rounded-2xl bg-[#1d1912] border border-[#4d3a1f] p-6 mb-6 shadow-md">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      <div className="max-w-[500px]">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-[#d97706] font-bold mb-1">
                          VERDICT · OPTIMIZATION #{(activeSelectedRun.iterationIndex ?? 0) + 1}
                        </div>
                        <h2 className="text-[34px] font-black text-[#fbbf24] tracking-tight mb-2 capitalize">
                          {activeSelectedRun.verdictType || "Completed"}
                        </h2>
                        <p className="text-[13px] text-[#e2e8f0] leading-relaxed">
                          {activeSelectedRun.selectorReasoning ||
                            "Review the tuning and unseen performance metrics below."}
                        </p>
                      </div>
                      <div className="flex flex-col items-start lg:items-end gap-3 flex-shrink-0">
                        <div className="flex items-center gap-4">
                          <div className="bg-[#12141a] border border-[#282f42] rounded-xl px-4 py-2.5 text-center min-w-[130px]">
                            <div className="text-[11px] text-[#8e95a2] mb-0.5">Tuning data · profit factor</div>
                            <div className="text-[24px] font-bold text-white font-mono">
                              {activeSelectedRun.tuningPf !== undefined
                                ? activeSelectedRun.tuningPf.toFixed(2)
                                : "—"}
                            </div>
                          </div>
                          <div className="bg-[#12141a] border border-[#282f42] rounded-xl px-4 py-2.5 text-center min-w-[130px]">
                            <div className="text-[11px] text-[#8e95a2] mb-0.5">Unseen data · profit factor</div>
                            <div className="text-[24px] font-bold text-[#fbbf24] font-mono">
                              {activeSelectedRun.unseenPf !== undefined
                                ? activeSelectedRun.unseenPf.toFixed(2)
                                : "—"}
                            </div>
                          </div>
                        </div>
                        {activeSelectedRun.retentionPercentage !== undefined && (
                          <div className="text-[11.5px] text-[#8e95a2]">
                            Kept {activeSelectedRun.retentionPercentage}% of tuning performance
                            {activeSelectedRun.profitableWindowsCount !== undefined &&
                              activeSelectedRun.totalWindowsCount !== undefined
                              ? ` · ${activeSelectedRun.profitableWindowsCount} of ${activeSelectedRun.totalWindowsCount} windows profitable`
                              : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#11141b] border border-[#1d2331] rounded-2xl p-5 mb-6 shadow-sm overflow-x-auto">
                    <table className="w-full text-left text-[12.5px]">
                      <thead>
                        <tr className="text-[11px] font-mono uppercase tracking-wider text-[#717a8c] border-b border-[#1c2230]">
                          <th className="pb-3 font-semibold">Window</th>
                          <th className="pb-3 font-semibold text-center">Tune PF</th>
                          <th className="pb-3 font-semibold text-center">Test PF</th>
                          <th className="pb-3 font-semibold text-center">Test Profit</th>
                          <th className="pb-3 font-semibold text-right">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181d2a]">
                        {windows.map((win) => (
                          <tr key={win.index} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-3 font-medium text-white">{win.label}</td>
                            <td className="py-3 text-center text-[#cbd5e1] font-mono">{win.tunePf.toFixed(2)}</td>
                            <td className="py-3 text-center text-[#cbd5e1] font-mono">{win.testPf.toFixed(2)}</td>
                            <td
                              className={`py-3 text-center font-mono ${win.testProfitUsd >= 0 ? "text-[#22c55e]" : "text-[#f87171]"
                                }`}
                            >
                              {win.testProfitUsd >= 0 ? `+$${win.testProfitUsd}` : `-$${Math.abs(win.testProfitUsd)}`}
                            </td>
                            <td className="py-3 text-right">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold text-[11.5px] ${win.passed ? "text-[#22c55e]" : "text-[#f87171]"
                                  }`}
                              >
                                {win.passed ? (
                                  <>
                                    <FiCheck className="w-3.5 h-3.5" /> Pass
                                  </>
                                ) : (
                                  <>
                                    <FiX className="w-3.5 h-3.5" /> Fail
                                  </>
                                )}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleMakeMoreRobustInChat}
                        className="py-2.5 px-5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[13px] font-semibold transition-colors shadow-md flex items-center gap-2"
                      >
                        <FiMessageSquare className="w-3.5 h-3.5" />
                        <span>Make it more robust in chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyVariant()}
                        className="py-2.5 px-4 rounded-xl bg-[#181d29] hover:bg-[#222838] border border-[#273045] text-[#cbd5e1] hover:text-white text-[13px] font-medium transition-colors flex items-center gap-1.5"
                      >
                        {copiedId === "winner" ? (
                          <>
                            <FiCheck className="w-3.5 h-3.5 text-[#22c55e]" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <FiCopy className="w-3.5 h-3.5" />
                            <span>Copy settings</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-4 text-[12px]">
                      <button
                        type="button"
                        onClick={handleExportCSV}
                        className="text-[#8e95a2] hover:text-white hover:underline transition-colors font-medium"
                      >
                        Save report
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: ERROR (Optimizer Unavailable) */}
              {currentStep === "error" && (
                <div className="max-w-[700px] mx-auto py-8">
                  <div className="rounded-2xl bg-[#1c1417] border border-[#4a1d28] p-6 shadow-xl mb-4">
                    <h2 className="text-[18px] font-bold text-[#f87171] mb-2">
                      Can&apos;t reach the optimizer right now
                    </h2>
                    <p className="text-[13px] text-[#e2e8f0] leading-relaxed mb-3">
                      Your settings are saved and no credits were used. We&apos;ll retry automatically.
                    </p>
                    <div className="text-[11.5px] text-[#8e95a2] font-mono mb-5">
                      {errorMessage || "Unable to connect to the optimization service."}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setCurrentStep("check")}
                        className="py-2 px-5 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[12.5px] font-semibold transition-colors flex items-center gap-2"
                      >
                        <FiRotateCw className="w-3.5 h-3.5" />
                        <span>Try again</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div >
  );
};
