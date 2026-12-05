"use client";
import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  FiCopy,
  FiCheck,
  FiX,
  FiExternalLink,
  FiClock,
  FiAlertTriangle,
  FiCode,
  FiBarChart2,
  FiColumns,
  FiMaximize2,
  FiArrowLeft,
} from "react-icons/fi";
import { Sparkles } from "lucide-react";
import { Chat, ChatMessage, GenerationStatus, BacktestOverview } from "../../types/chat";
import { hasBacktestOverview } from "../../utils/messageState";
import {
  generateStrategyFilename,
  generateStrategyShortName,
  getDisplayUserPrompt,
} from "../../utils/strategyNaming";
import { isExplanationRequest } from "../../utils/promptTypes";
import { renderPineCodeTokens } from "../code/SyntaxHighlighter";

export interface StrategyWorkspacePaneProps {
  activeChat: Chat | null;
  selectedMessage: ChatMessage | null;
  selectedVersionNumber: number;
  assistantLoading: boolean;
  generationStatus: GenerationStatus;
  sendButtonState?: "idle" | "generating" | "compiling";
  showCodeView: boolean;
  setShowCodeView: (show: boolean) => void;
  realisticCosts: boolean;
  setRealisticCosts: (enabled: boolean) => void;
  showCopyGuide: boolean;
  setShowCopyGuide: (show: boolean) => void;
  onCopyCode: (code: string) => void;
  codeCopied: boolean;
  setZoomedImage: (url: string | null) => void;
  isOlderVersion?: boolean;
  hasBacktest?: boolean;
  activeVersionLabel?: string;
  onRestoreVersion?: () => void;
  onBackToLatest?: () => void;
  isCompilationError?: boolean;
  isZeroTrades?: boolean;
  onRetry?: () => void;
  onSimplifyPrompt?: () => void;
  onShowCodeAnyway?: () => void;
  onLoosenRules?: () => void;
  onExplainRules?: () => void;
  onExplainCodeLine?: (codeLine: string) => void;
  onRerunWithCosts?: (commission?: string, slippage?: string) => void;
  onRerunWithoutCosts?: () => void;
  onOpenOptimizer?: () => void;
}

const CANDLES = [
  { x: 12, o: 122, c: 128, h: 118, l: 132, bull: false },
  { x: 24, o: 128, c: 133, h: 125, l: 136, bull: false },
  { x: 36, o: 133, c: 130, h: 128, l: 135, bull: true },
  { x: 48, o: 130, c: 137, h: 129, l: 141, bull: false },
  { x: 60, o: 137, c: 143, h: 135, l: 147, bull: false, sell: true },
  { x: 72, o: 143, c: 149, h: 140, l: 153, bull: false },
  { x: 84, o: 149, c: 146, h: 143, l: 152, bull: true },
  { x: 96, o: 146, c: 153, h: 144, l: 157, bull: false },
  { x: 108, o: 153, c: 158, h: 150, l: 162, bull: false },
  { x: 120, o: 158, c: 154, h: 151, l: 160, bull: true },
  { x: 132, o: 154, c: 159, h: 152, l: 163, bull: false },
  { x: 144, o: 159, c: 162, h: 156, l: 166, bull: false },
  { x: 156, o: 162, c: 158, h: 155, l: 165, bull: true },
  { x: 168, o: 158, c: 161, h: 155, l: 164, bull: false },
  { x: 180, o: 161, c: 165, h: 159, l: 169, bull: false },
  { x: 192, o: 165, c: 160, h: 157, l: 167, bull: true },
  { x: 204, o: 160, c: 164, h: 158, l: 168, bull: false },
  { x: 216, o: 164, c: 168, h: 162, l: 172, bull: false },
  { x: 228, o: 168, c: 163, h: 160, l: 170, bull: true },
  { x: 240, o: 163, c: 157, h: 154, l: 165, bull: true, buy: true },
  { x: 252, o: 157, c: 152, h: 149, l: 159, bull: true },
  { x: 264, o: 152, c: 155, h: 150, l: 158, bull: false },
  { x: 276, o: 155, c: 148, h: 145, l: 157, bull: true },
  { x: 288, o: 148, c: 142, h: 139, l: 150, bull: true },
  { x: 300, o: 142, c: 136, h: 133, l: 145, bull: true, buy: true },
  { x: 312, o: 136, c: 139, h: 134, l: 142, bull: false },
  { x: 324, o: 139, c: 131, h: 128, l: 141, bull: true },
  { x: 336, o: 131, c: 125, h: 122, l: 133, bull: true },
  { x: 348, o: 125, c: 120, h: 117, l: 128, bull: true },
  { x: 360, o: 120, c: 114, h: 111, l: 122, bull: true },
  { x: 372, o: 114, c: 117, h: 112, l: 120, bull: false, sell: true },
  { x: 384, o: 117, c: 110, h: 107, l: 119, bull: true },
  { x: 396, o: 110, c: 105, h: 102, l: 113, bull: true },
  { x: 408, o: 105, c: 99, h: 96, l: 107, bull: true, buy: true },
  { x: 420, o: 99, c: 95, h: 92, l: 102, bull: true },
  { x: 432, o: 95, c: 98, h: 93, l: 101, bull: false },
  { x: 444, o: 98, c: 91, h: 88, l: 100, bull: true },
  { x: 456, o: 91, c: 86, h: 83, l: 94, bull: true },
  { x: 468, o: 86, c: 82, h: 79, l: 89, bull: true },
  { x: 480, o: 82, c: 85, h: 80, l: 88, bull: false },
  { x: 492, o: 85, c: 79, h: 76, l: 87, bull: true },
  { x: 504, o: 79, c: 75, h: 72, l: 82, bull: true },
  { x: 516, o: 75, c: 71, h: 68, l: 78, bull: true },
  { x: 528, o: 71, c: 68, h: 65, l: 74, bull: true },
  { x: 540, o: 68, c: 71, h: 66, l: 74, bull: false, sell: true },
  { x: 552, o: 71, c: 65, h: 62, l: 73, bull: true },
  { x: 564, o: 65, c: 61, h: 58, l: 68, bull: true },
  { x: 576, o: 61, c: 58, h: 55, l: 64, bull: true },
];

export interface MarketInfo {
  symbol: string;
  timeframe: string;
  dateRange: string;
}

export interface StrategyParams {
  initialCapital: string;
  qtyDescription: string;
  hasTradingCosts: boolean;
  commissionText: string;
  slippageText: string;
  hasConfirmedBar: boolean;
  hasStopLoss: boolean;
}

export interface AutoCheckItem {
  id: string;
  title: string;
  description: string;
  passed: boolean;
  isPrimary: boolean;
}

export function detectMarketInfo(
  query?: string,
  chatTitle?: string,
  code?: string,
): MarketInfo {
  let symbol = "AAPL";
  let timeframe = "1D";
  const currentYear = new Date().getFullYear();
  const dateRange = `JAN-OCT ${currentYear}`;

  const fullText = `${query || ""} ${chatTitle || ""}`;

  // Timeframe detection
  const tfMatch = fullText.match(
    /\b(1m|3m|5m|15m|30m|45m|1h|2h|3h|4h|1d|daily|1w|weekly|1M)\b/i,
  );
  if (tfMatch) {
    const rawTf = tfMatch[1].toUpperCase();
    if (rawTf === "DAILY") timeframe = "1D";
    else if (rawTf === "WEEKLY") timeframe = "1W";
    else timeframe = rawTf;
  }

  // Symbol detection
  const cryptoMatch = fullText.match(
    /\b((?:BTC|ETH|SOL|BNB|XRP|DOGE|ADA)(?:USDT|USDC|USD|PERP)?)\b/i,
  );
  const forexMatch = fullText.match(
    /\b(EURUSD|GBPUSD|USDJPY|AUDUSD|USDCAD|USDCHF|NZDUSD|EURGBP|EURJPY|GBPJPY|XAUUSD|GOLD)\b/i,
  );
  const stockMatch = fullText.match(
    /\b(AAPL|TSLA|NVDA|MSFT|AMZN|GOOGL|GOOG|META|SPY|QQQ|IWM|DIA|AMD|NFLX|COIN)\b/i,
  );

  if (cryptoMatch) {
    symbol = cryptoMatch[1].toUpperCase();
  } else if (forexMatch) {
    symbol = forexMatch[1].toUpperCase();
  } else if (stockMatch) {
    symbol = stockMatch[1].toUpperCase();
  } else if (code) {
    const codeTicker =
      code.match(/ticker\.standard\s*\(\s*["']([^"']+)["']/i) ||
      code.match(/request\.security\s*\(\s*["']([^"']+)["']/i);
    if (codeTicker) {
      symbol = codeTicker[1].toUpperCase();
    }
  }

  return { symbol, timeframe, dateRange };
}

export function extractStrategyParams(
  code: string,
  realisticCosts: boolean,
): StrategyParams {
  let initialCapital = "$10,000";
  let qtyDescription = "10% per trade";
  let hasTradingCosts = realisticCosts;
  let commissionText = "0.1%";
  let slippageText = "1 tick";

  // Check initial_capital
  const capMatch = code.match(/initial_capital\s*=\s*([0-9.]+)/i);
  if (capMatch) {
    const num = parseFloat(capMatch[1]);
    if (!isNaN(num)) {
      initialCapital = `$${num.toLocaleString()}`;
    }
  }

  // Check default_qty_value & type
  const qtyValMatch = code.match(/default_qty_value\s*=\s*([0-9.]+)/i);
  const qtyTypeMatch = code.match(
    /default_qty_type\s*=\s*strategy\.(percent_of_equity|fixed|cash)/i,
  );
  if (qtyValMatch) {
    const val = qtyValMatch[1];
    const type = qtyTypeMatch ? qtyTypeMatch[1] : "percent_of_equity";
    if (type === "percent_of_equity") {
      qtyDescription = `${val}% per trade`;
    } else if (type === "fixed") {
      qtyDescription = `${val} contract${val === "1" ? "" : "s"} per trade`;
    } else if (type === "cash") {
      qtyDescription = `$${parseFloat(val).toLocaleString()} per trade`;
    }
  }

  // Check commission in code
  const commValMatch = code.match(/commission_value\s*=\s*([0-9.]+)/i);
  const commTypeMatch = code.match(
    /commission_type\s*=\s*strategy\.commission\.(percent|cash_per_contract|cash_per_order)/i,
  );
  const slipMatch = code.match(/slippage\s*=\s*([0-9.]+)/i);

  if (commValMatch && parseFloat(commValMatch[1]) > 0) {
    hasTradingCosts = true;
    const commVal = commValMatch[1];
    const commType = commTypeMatch ? commTypeMatch[1] : "percent";
    if (commType === "percent") {
      commissionText = `${commVal}%`;
    } else {
      commissionText = `$${commVal}`;
    }
  }

  if (slipMatch) {
    const slipVal = parseFloat(slipMatch[1]);
    if (slipVal > 0) {
      hasTradingCosts = true;
      slippageText = `${slipMatch[1]} tick${slipMatch[1] === "1" ? "" : "s"}`;
    } else {
      slippageText = "0 ticks";
    }
  }

  if (realisticCosts && !commValMatch && !slipMatch) {
    hasTradingCosts = true;
    commissionText = "0.1%";
    slippageText = "1 tick";
  }

  // Confirmed bar execution check
  const hasConfirmedBar =
    code.includes("barstate.isconfirmed") ||
    /process_orders_on_close\s*=\s*true/i.test(code);

  // Stop loss check
  const hasStopLoss =
    /strategy\.exit\s*\([^)]*\b(stop|loss)\s*=/i.test(code) ||
    /stop_loss|stopLoss|stopPrice|trailingStop/i.test(code);

  return {
    initialCapital,
    qtyDescription,
    hasTradingCosts,
    commissionText,
    slippageText,
    hasConfirmedBar,
    hasStopLoss,
  };
}

export function buildBeforeYouTradeChecks(
  overview: BacktestOverview | null | undefined,
  params: StrategyParams,
  marketInfo: MarketInfo,
): AutoCheckItem[] {
  const checks: AutoCheckItem[] = [];

  // Check 1: Trading costs
  if (params.hasTradingCosts) {
    checks.push({
      id: "costs",
      title: "Trading costs included",
      description: `${params.commissionText} commission and ${params.slippageText} slippage applied per trade.`,
      passed: true,
      isPrimary: true,
    });
  } else {
    checks.push({
      id: "costs",
      title: "No trading costs",
      description:
        'Real trades pay commission and slippage, so real profit will be lower. Use "Re-run with realistic costs" above.',
      passed: false,
      isPrimary: true,
    });
  }

  // Check 2: Win rate (ACTUAL DATA!)
  const winRateRaw = overview?.win_rate;
  const winRateNum = winRateRaw ? parseFloat(winRateRaw.replace("%", "")) : 0;
  const totalTradesNum = overview?.total_trades
    ? parseInt(overview.total_trades, 10)
    : 0;

  if (!winRateRaw || winRateRaw === "-" || totalTradesNum === 0) {
    checks.push({
      id: "winrate",
      title: "No trade history",
      description:
        "Backtest generated 0 closed trades on this historical period.",
      passed: false,
      isPrimary: true,
    });
  } else if (winRateNum < 40) {
    checks.push({
      id: "winrate",
      title: `Low win rate (${overview?.win_rate})`,
      description: `Most trades lose (${overview?.win_rate} win rate). Expect drawdown periods before reaching a winning trade.`,
      passed: false,
      isPrimary: true,
    });
  } else if (winRateNum >= 50) {
    checks.push({
      id: "winrate",
      title: `High win rate (${overview?.win_rate})`,
      description: `Majority of closed trades (${overview?.win_rate}) ended in profit over ${overview?.total_trades} trades.`,
      passed: true,
      isPrimary: true,
    });
  } else {
    checks.push({
      id: "winrate",
      title: `Moderate win rate (${overview?.win_rate})`,
      description: `${overview?.win_rate} win rate across ${overview?.total_trades} trades. Requires strong risk-reward ratio to maintain profitability.`,
      passed: true,
      isPrimary: true,
    });
  }

  // Check 3: Tested on one market only
  checks.push({
    id: "market",
    title: `Tested on one market only (${marketInfo.symbol} · ${marketInfo.timeframe})`,
    description: `Results are for ${marketInfo.symbol} on the ${marketInfo.timeframe} timeframe. Test other symbols and timeframes in TradingView before trusting it.`,
    passed: false,
    isPrimary: true,
  });

  // Check 4: Confirmed bar execution (repainting prevention)
  if (params.hasConfirmedBar) {
    checks.push({
      id: "execution",
      title: "Confirmed bar execution",
      description:
        "Uses barstate.isconfirmed or process_orders_on_close to avoid lookahead bias and repainting.",
      passed: true,
      isPrimary: false,
    });
  } else {
    checks.push({
      id: "execution",
      title: "Intrabar order execution",
      description:
        "Orders evaluate intrabar without barstate.isconfirmed. Live fills may differ from historical bar closes.",
      passed: false,
      isPrimary: false,
    });
  }

  // Check 5: Stop loss protection
  if (params.hasStopLoss) {
    checks.push({
      id: "stoploss",
      title: "Stop loss protection included",
      description:
        "Every entry places a protective stop exit order to limit downside loss.",
      passed: true,
      isPrimary: false,
    });
  } else {
    checks.push({
      id: "stoploss",
      title: "No stop loss protection",
      description: "If price drops, there's no automatic exit.",
      passed: false,
      isPrimary: false,
    });
  }

  // Check 6: Profit factor
  const pfRaw = overview?.profit_factor;
  const pfNum = pfRaw ? parseFloat(pfRaw) : 0;
  if (pfNum >= 1.5) {
    checks.push({
      id: "profit_factor",
      title: `Strong profit factor (${overview?.profit_factor})`,
      description: `Strategy generates $${overview?.profit_factor} in gross profits for every $1 of gross losses.`,
      passed: true,
      isPrimary: false,
    });
  } else if (pfNum >= 1.0) {
    checks.push({
      id: "profit_factor",
      title: `Modest profit factor (${overview?.profit_factor})`,
      description: `Strategy made slightly more gross profit than gross losses ($${overview?.profit_factor} per $1 lost).`,
      passed: true,
      isPrimary: false,
    });
  } else if (pfNum > 0) {
    checks.push({
      id: "profit_factor",
      title: `Negative profit factor (${overview?.profit_factor})`,
      description: `Strategy lost more gross money than it made ($${overview?.profit_factor} per $1 lost). Net PnL is negative.`,
      passed: false,
      isPrimary: false,
    });
  }

  // Check 7: Trade sample size
  if (totalTradesNum >= 50) {
    checks.push({
      id: "sample_size",
      title: `Statistically significant sample (${totalTradesNum} trades)`,
      description: `Over 50 closed trades provides statistical confidence in backtest results.`,
      passed: true,
      isPrimary: false,
    });
  } else if (totalTradesNum > 0) {
    checks.push({
      id: "sample_size",
      title: `Small sample size (${totalTradesNum} trades)`,
      description: `Fewer than 50 trades in the backtest. Results may be subject to overfitting or sample bias.`,
      passed: false,
      isPrimary: false,
    });
  }

  return checks;
}

const DEFAULT_STREAMING_LINES: string[] = [];

export const StrategyWorkspacePane: React.FC<StrategyWorkspacePaneProps> = ({
  activeChat,
  selectedMessage,
  selectedVersionNumber,
  assistantLoading,
  generationStatus,
  sendButtonState = "idle",
  showCodeView,
  setShowCodeView,
  realisticCosts,
  setRealisticCosts,
  showCopyGuide,
  setShowCopyGuide,
  onCopyCode,
  codeCopied,
  setZoomedImage,
  isOlderVersion = false,
  hasBacktest: hasBacktestProp,
  activeVersionLabel = "",
  onRestoreVersion,
  onBackToLatest,
  isCompilationError = false,
  isZeroTrades = false,
  onRetry,
  onSimplifyPrompt,
  onShowCodeAnyway,
  onLoosenRules,
  onExplainRules,
  onExplainCodeLine,
  onRerunWithCosts,
  onRerunWithoutCosts,
  onOpenOptimizer,
}) => {
  const [showAllResults, setShowAllResults] = useState(false);
  const [showAllChecks, setShowAllChecks] = useState(false);
  const [isSplitView, setIsSplitView] = useState(false);

  const hasBacktest = useMemo(() => {
    if (typeof hasBacktestProp === "boolean") return hasBacktestProp;
    return hasBacktestOverview(selectedMessage);
  }, [hasBacktestProp, selectedMessage]);

  const effectiveSplitView = hasBacktest && isSplitView;

  const isExplain = useMemo(() => {
    const latestChatMsg = activeChat?.messages?.[activeChat.messages.length - 1];
    return (
      generationStatus.phase === "explaining" ||
      (generationStatus.intent || "").toUpperCase() === "EXPLAIN" ||
      (selectedMessage?.type || "").toLowerCase() === "explain" ||
      isExplanationRequest(
        selectedMessage?.query,
        selectedMessage?.type,
        generationStatus.intent,
        generationStatus.phase,
      ) ||
      isExplanationRequest(
        latestChatMsg?.query,
        latestChatMsg?.type,
        generationStatus.intent,
        generationStatus.phase,
      )
    );
  }, [
    generationStatus.phase,
    generationStatus.intent,
    selectedMessage?.type,
    selectedMessage?.query,
    activeChat?.messages,
  ]);

  const isGenerating = useMemo(() => {
    if (isOlderVersion) return false;
    if (isCompilationError || isZeroTrades) return false;
    if (isExplain) return false;

    if (sendButtonState === "generating" || sendButtonState === "compiling") return true;
    if (assistantLoading) return true;
    if (selectedMessage?.isStreaming) return true;
    if (
      generationStatus.stage !== "idle" &&
      generationStatus.stage !== "error"
    ) {
      if (generationStatus.phase === "success" && !assistantLoading) {
        return false;
      }
      return true;
    }
    return false;
  }, [
    isOlderVersion,
    isCompilationError,
    isZeroTrades,
    isExplain,
    sendButtonState,
    assistantLoading,
    generationStatus.stage,
    generationStatus.phase,
    selectedMessage?.isStreaming,
  ]);

  const realCodeLines = useMemo(() => {
    const raw = selectedMessage?.code?.trim();
    if (!raw) return null;
    const cleaned = raw
      .replace(/^```(?:pine|pinescript)?\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .trim();
    if (!cleaned) return null;
    return cleaned
      .replace(/\r\n/g, "\n")
      .split("\n")
      .filter((line) => !/^\s*```(?:pine|pinescript)?\s*$/i.test(line));
  }, [selectedMessage?.code]);

  const generatingLines = useMemo(() => {
    if (realCodeLines && realCodeLines.length > 0) {
      return realCodeLines;
    }
    return [];
  }, [realCodeLines]);

  const generatingCurrentLine = useMemo(() => {
    if (realCodeLines && realCodeLines.length > 0) {
      return realCodeLines.length;
    }
    return 0;
  }, [realCodeLines]);

  const generatingTotalLines = useMemo(() => {
    if (realCodeLines && realCodeLines.length > 0) {
      return Math.max(38, Math.round(realCodeLines.length * 1.15));
    }
    return 0;
  }, [realCodeLines]);

  const effectiveCode = useMemo(() => {
    const raw = selectedMessage?.code?.trim();
    if (raw && raw.length > 0) {
      let cleaned = raw
        .replace(/^```(?:pine|pinescript)?\s*\n?/i, "")
        .replace(/\n?```\s*$/i, "")
        .trim();
      // Remove any inner standalone markdown fence lines
      cleaned = cleaned
        .split("\n")
        .filter((line) => !/^\s*```(?:pine|pinescript)?\s*$/i.test(line))
        .join("\n");
      if (realisticCosts && !/commission_value\s*=/i.test(cleaned)) {
        if (/strategy\s*\([^)]*\)/i.test(cleaned)) {
          return cleaned.replace(
            /(strategy\s*\([^)]*)(\))/i,
            "$1, commission_type=strategy.commission.percent, commission_value=0.1, slippage=1$2",
          );
        }
      }
      return cleaned;
    }
    return "";
  }, [selectedMessage?.code, realisticCosts]);

  const codeLines = useMemo(() => {
    if (!effectiveCode) return [];
    return effectiveCode.replace(/\r\n/g, "\n").split("\n");
  }, [effectiveCode]);

  const filename = useMemo(() => {
    return generateStrategyFilename(activeChat?.title, effectiveCode);
  }, [activeChat?.title, effectiveCode]);

  const liveCodeContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to follow real-time streaming code lines
  useEffect(() => {
    if (isGenerating && liveCodeContainerRef.current && generatingCurrentLine > 0) {
      liveCodeContainerRef.current.scrollTop = liveCodeContainerRef.current.scrollHeight;
    }
  }, [isGenerating, generatingCurrentLine]);

  // Highlight & Explain Code Popover State
  const [selectedLineIdx, setSelectedLineIdx] = useState<number | null>(null);
  const [codeToExplain, setCodeToExplain] = useState<string | null>(null);
  const [popoverPosition, setPopoverPosition] = useState<{
    top: number;
    left: number;
    placeBelow: boolean;
  } | null>(null);

  const codeScrollContainerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Reset highlight & popover when showCodeView or effectiveCode changes
  useEffect(() => {
    setPopoverPosition(null);
    setCodeToExplain(null);
    setSelectedLineIdx(null);
  }, [showCodeView, effectiveCode]);

  // Click outside & Escape key listeners
  useEffect(() => {
    if (!popoverPosition) return;

    const handleDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        codeScrollContainerRef.current &&
        !codeScrollContainerRef.current.contains(target)
      ) {
        setPopoverPosition(null);
        setCodeToExplain(null);
        setSelectedLineIdx(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPopoverPosition(null);
        setCodeToExplain(null);
        setSelectedLineIdx(null);
      }
    };

    document.addEventListener("mousedown", handleDocClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleDocClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [popoverPosition]);

  // Handle text selection inside the code container (mouse highlight)
  const handleCodeContainerMouseUp = useCallback(() => {
    setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const text = selection.toString().trim();
      if (!text) return;

      const container = codeScrollContainerRef.current;
      if (!container || selection.rangeCount === 0) return;

      const range = selection.getRangeAt(0);
      if (!container.contains(range.commonAncestorContainer)) return;

      const rect = range.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const scrollTop = container.scrollTop;
      const relTop = rect.top - containerRect.top + scrollTop;
      const relLeft = rect.left - containerRect.left + rect.width / 2;

      const placeBelow = rect.top - containerRect.top < 38;
      const top = placeBelow
        ? rect.bottom - containerRect.top + scrollTop + 6
        : relTop - 6;

      const left = Math.max(60, Math.min(relLeft, containerRect.width - 60));

      setSelectedLineIdx(null);
      setCodeToExplain(text);
      setPopoverPosition({ top, left, placeBelow });
    }, 15);
  }, []);

  // Handle clicking a specific code line
  const handleLineClick = useCallback(
    (idx: number, lineText: string, e: React.MouseEvent<HTMLDivElement>) => {
      const selection = window.getSelection();
      if (
        selection &&
        !selection.isCollapsed &&
        selection.toString().trim().length > 0
      ) {
        return;
      }

      const clean = lineText.trim();
      if (!clean) {
        setPopoverPosition(null);
        setCodeToExplain(null);
        setSelectedLineIdx(null);
        return;
      }

      if (selectedLineIdx === idx && popoverPosition) {
        setPopoverPosition(null);
        setCodeToExplain(null);
        setSelectedLineIdx(null);
        return;
      }

      const container = codeScrollContainerRef.current;
      if (!container) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      const scrollTop = container.scrollTop;
      const relTop = rect.top - containerRect.top + scrollTop;
      const relLeft = Math.min(160, containerRect.width / 2);

      const placeBelow = rect.top - containerRect.top < 38;
      const top = placeBelow
        ? rect.bottom - containerRect.top + scrollTop + 6
        : relTop - 6;

      const left = Math.max(60, Math.min(relLeft, containerRect.width - 60));

      setSelectedLineIdx(idx);
      setCodeToExplain(clean);
      setPopoverPosition({ top, left, placeBelow });
    },
    [selectedLineIdx, popoverPosition],
  );

  // Handle explain button click
  const handleExplainClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (!codeToExplain) return;
      onExplainCodeLine?.(codeToExplain);
      setPopoverPosition(null);
      setCodeToExplain(null);
      setSelectedLineIdx(null);
      window.getSelection()?.removeAllRanges();
    },
    [codeToExplain, onExplainCodeLine],
  );

  // User query & market info detection from actual context
  const userQuery = useMemo(() => {
    if (selectedMessage?.query) return selectedMessage.query;
    if (activeChat?.messages) {
      for (let i = activeChat.messages.length - 1; i >= 0; i--) {
        if (activeChat.messages[i]?.query) {
          return activeChat.messages[i].query;
        }
      }
    }
    return "";
  }, [selectedMessage?.query, activeChat?.messages]);

  const marketInfo = useMemo(() => {
    return detectMarketInfo(userQuery, activeChat?.title, effectiveCode);
  }, [userQuery, activeChat?.title, effectiveCode]);

  const strategyParams = useMemo(() => {
    return extractStrategyParams(effectiveCode, realisticCosts);
  }, [effectiveCode, realisticCosts]);

  const [showCustomCostInputs, setShowCustomCostInputs] = useState(false);
  const [customCommission, setCustomCommission] = useState("0.1");
  const [commissionType, setCommissionType] = useState<"percent" | "cash">("percent");
  const [customSlippage, setCustomSlippage] = useState("1");

  useEffect(() => {
    if (strategyParams.hasTradingCosts) {
      if (strategyParams.commissionText.includes("%")) {
        setCommissionType("percent");
        setCustomCommission(strategyParams.commissionText.replace("%", "").trim());
      } else if (strategyParams.commissionText.includes("$")) {
        setCommissionType("cash");
        setCustomCommission(strategyParams.commissionText.replace("$", "").trim());
      }
      const slipMatch = strategyParams.slippageText.match(/(\d+)/);
      if (slipMatch) {
        setCustomSlippage(slipMatch[1]);
      }
    }
  }, [strategyParams.hasTradingCosts, strategyParams.commissionText, strategyParams.slippageText]);

  const handleRerunSuggestedCosts = useCallback(() => {
    setRealisticCosts(true);
    if (onRerunWithCosts) {
      onRerunWithCosts("0.1%", "1 tick");
    }
  }, [onRerunWithCosts, setRealisticCosts]);

  const handleApplyCustomCosts = useCallback(() => {
    const rawComm = customCommission.trim();
    const parsedComm = parseFloat(rawComm);
    const commVal = !isNaN(parsedComm) && parsedComm >= 0 ? rawComm : "0.1";

    const rawSlip = customSlippage.trim();
    const parsedSlip = parseInt(rawSlip, 10);
    const slipVal = !isNaN(parsedSlip) && parsedSlip >= 0 ? rawSlip : "1";

    const commFormatted =
      commissionType === "percent" ? `${commVal}%` : `$${commVal}`;
    const slipFormatted = `${slipVal} tick${slipVal === "1" ? "" : "s"}`;

    setRealisticCosts(true);
    setShowCustomCostInputs(false);
    if (onRerunWithCosts) {
      onRerunWithCosts(commFormatted, slipFormatted);
    }
  }, [customCommission, customSlippage, commissionType, onRerunWithCosts, setRealisticCosts]);

  const handleRerunWithoutCosts = useCallback(() => {
    setRealisticCosts(false);
    setShowCustomCostInputs(false);
    if (onRerunWithoutCosts) {
      onRerunWithoutCosts();
    }
  }, [onRerunWithoutCosts, setRealisticCosts]);

  // Find baseline message before costs were applied (immediate earlier version without costs)
  const baselineWithoutCosts = useMemo(() => {
    if (!strategyParams.hasTradingCosts || !activeChat?.messages || !selectedMessage) return null;
    const msgs = activeChat.messages;
    const currentIdx = msgs.indexOf(selectedMessage);
    const searchEnd = currentIdx > 0 ? currentIdx - 1 : msgs.length - 1;
    for (let i = searchEnd; i >= 0; i--) {
      const msg = msgs[i];
      if (msg.code && msg.overview?.total_pnl && msg !== selectedMessage) {
        const hasCostsInCode = /commission_value\s*=/i.test(msg.code);
        if (!hasCostsInCode) {
          const match = msg.overview.total_pnl.match(/\(([+-]?[0-9.]+%)\)/);
          return match ? match[1] : msg.overview.total_pnl;
        }
      }
    }
    return null;
  }, [strategyParams.hasTradingCosts, activeChat?.messages, selectedMessage]);

  // Derived metric values matching actual backtest data
  const overview = selectedMessage?.overview;

  const pnlParsed = useMemo(() => {
    const raw = overview?.total_pnl?.trim() || "";
    if (!raw || raw === "-") {
      return {
        display: "-",
        sub: "no closed trades",
        isNegative: false,
        isZero: true,
      };
    }

    const isNegative = raw.startsWith("-");
    const match = raw.match(/^([+-])?\$?([0-9,.]+)\s*(?:\(([+-]?[0-9.]+%)\))?/);
    if (match) {
      const sign = isNegative ? "-" : (raw.startsWith("+") ? "+" : "");
      const rawNum = match[2];
      const cleanNumStr = rawNum.includes(",")
        ? rawNum.replace(/,/g, "")
        : (/\.\d{3}$/.test(rawNum) ? rawNum.replace(/\./g, "") : rawNum);
      const numVal = parseFloat(cleanNumStr);
      let display = raw;
      if (!isNaN(numVal)) {
        const rounded = Math.round(numVal);
        const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        display = `${sign}$${formatted}`;
      }

      let sub = isNegative ? "net loss" : "net profit";
      if (match[3]) {
        const pctNum = parseFloat(match[3].replace(/[()%]/g, ""));
        if (!isNaN(pctNum)) {
          const pctSign = pctNum >= 0 ? "+" : "-";
          const absPctStr = Number.isInteger(pctNum) ? Math.abs(pctNum).toString() : Math.abs(pctNum).toFixed(2);
          sub = `${pctSign}${absPctStr}% return on ${strategyParams.initialCapital || "$10,000"}`;
        } else {
          sub = `${match[3]} return on ${strategyParams.initialCapital || "$10,000"}`;
        }
      }

      return {
        display,
        sub,
        isNegative,
        isZero: false,
      };
    }

    return {
      display: raw,
      sub: isNegative ? "net loss" : "net profit",
      isNegative,
      isZero: false,
    };
  }, [overview?.total_pnl, strategyParams.initialCapital]);

  const winRateParsed = useMemo(() => {
    const raw = overview?.win_rate?.trim() || "";
    if (!raw || raw === "-") {
      return {
        display: "-",
        sub: "no closed trades",
        isLow: false,
        isHigh: false,
      };
    }

    const num = parseFloat(raw.replace("%", ""));
    const trades =
      overview?.total_trades && overview.total_trades !== "-"
        ? overview.total_trades
        : null;
    const sub = trades ? `${trades} closed trades` : "win rate across trades";

    const display = !isNaN(num) ? (Number.isInteger(num) ? `${num}%` : `${num.toFixed(2)}%`) : raw;

    return {
      display,
      sub,
      isLow: num < 40 && num > 0,
      isHigh: num >= 50,
    };
  }, [overview?.win_rate, overview?.total_trades]);

  const worstDipParsed = useMemo(() => {
    const pct = overview?.max_drawdown_pct?.trim() || "";
    const val = overview?.max_drawdown_value?.trim() || "";
    if ((!pct || pct === "-") && (!val || val === "-")) {
      return {
        display: "-",
        sub: "equity drawdown",
      };
    }

    let display = pct && pct !== "-" ? pct : val;
    if (pct && pct !== "-") {
      const num = parseFloat(pct.replace("%", ""));
      if (!isNaN(num)) {
        display = `-${Math.abs(num).toFixed(2)}%`;
      }
    }

    let cleanVal = val;
    if (val && val !== "-") {
      const valMatch = val.match(/^([+-])?\$?([0-9,.]+)/);
      if (valMatch) {
        const valSign = val.startsWith("-") ? "-" : (val.startsWith("+") ? "+" : "");
        const rawNum = valMatch[2];
        const cleanNum = rawNum.includes(",")
          ? rawNum.replace(/,/g, "")
          : (/\.\d{3}$/.test(rawNum) ? rawNum.replace(/\./g, "") : rawNum);
        const parsed = parseFloat(cleanNum);
        if (!isNaN(parsed)) {
          const rounded = Math.round(parsed);
          const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
          cleanVal = `${valSign}$${formatted}`;
        }
      }
    }

    const sub =
      cleanVal && cleanVal !== "-" && display !== cleanVal
        ? `${cleanVal} max drawdown`
        : "max equity drawdown";

    return {
      display,
      sub,
    };
  }, [overview?.max_drawdown_pct, overview?.max_drawdown_value]);

  const profitFactorParsed = useMemo(() => {
    const raw = overview?.profit_factor?.trim() || "";
    if (!raw || raw === "-") {
      return {
        display: "-",
        sub: "",
        color: "text-white",
      };
    }
    const num = parseFloat(raw);
    const color =
      num >= 1.0 ? "text-[#22c55e]" : num > 0 ? "text-[#f87171]" : "text-white";
    return {
      display: raw,
      sub: "won per $1 lost",
      color,
    };
  }, [overview?.profit_factor]);

  const beforeYouTradeChecks = useMemo(() => {
    return buildBeforeYouTradeChecks(overview, strategyParams, marketInfo);
  }, [overview, strategyParams, marketInfo]);

  const toReviewCount = useMemo(() => {
    return beforeYouTradeChecks.filter((c) => !c.passed).length;
  }, [beforeYouTradeChecks]);

  const displayedChecks = useMemo(() => {
    if (showAllChecks) {
      return beforeYouTradeChecks;
    }
    const sorted = [...beforeYouTradeChecks].sort((a, b) => {
      if (!a.passed && b.passed) return -1;
      if (a.passed && !b.passed) return 1;
      if (a.isPrimary && !b.isPrimary) return -1;
      if (!a.isPrimary && b.isPrimary) return 1;
      return 0;
    });
    return sorted.slice(0, 3);
  }, [beforeYouTradeChecks, showAllChecks]);

  return (
    <div className="flex-1 flex min-w-0 h-full overflow-hidden bg-[#0e1013] text-left select-text relative">
      {/* V1 · Proposal 2: Generating State */}
      {isGenerating ? (
        <div className="flex-1 flex flex-col h-full min-h-0 bg-[#0e1013] overflow-hidden select-text">
          {/* Header Bar matching Reference Image */}
          <div className="h-[46px] px-6 flex items-center justify-between border-b border-[#1f242d] bg-[#0e1013] flex-shrink-0 select-none">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[13px] font-semibold text-white truncate">
                {generationStatus.phase === "refining"
                  ? "Refining Pine Script v6 (fixing compiler issues)..."
                  : generationStatus.stage === "compiling"
                    ? "Compiling with TradingView v6..."
                    : "Writing Pine Script v6, live"}
              </span>
              <span className="text-[12px] font-mono text-[#7d8596] flex-shrink-0">
                {generatingCurrentLine > 0
                  ? `line ${generatingCurrentLine} of ~${generatingTotalLines}`
                  : generationStatus.message &&
                    generationStatus.message !== "idle" &&
                    generationStatus.message !== "Completed" &&
                    generationStatus.message !== "Script Validated Successfully!"
                    ? generationStatus.message
                    : "Thinking..."}
              </span>
            </div>
            <div className="text-[12px] text-[#7d8596] flex-shrink-0 hidden sm:block">
              Results appear here once it compiles
            </div>
          </div>

          {/* Live Code Editor Box with Auto-scroll to follow real-time streaming */}
          <div
            ref={liveCodeContainerRef}
            className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5 min-w-0"
          >
            <div className="w-full rounded-xl bg-[#111419] border border-[#1f242d] p-4 sm:p-5 font-mono text-sm leading-[1.6] text-[#F1F5F9] shadow-md select-text min-h-[580px] overflow-x-hidden">
              {generatingLines.length > 0 ? (
                generatingLines.map((line, idx) => {
                  const lineNum = idx + 1;
                  const isCurrentLine = lineNum === generatingCurrentLine;
                  return (
                    <div
                      key={idx}
                      className={`flex items-center min-h-[1.6em] py-[1.5px] px-1 rounded transition-colors min-w-0 overflow-x-hidden ${isCurrentLine
                        ? "bg-white/[0.08] border-l-2 border-[#5b9cf6]"
                        : "hover:bg-white/[0.03]"
                        }`}
                    >
                      <span
                        className={`w-11 text-right pr-3 mr-3 select-none text-sm flex-shrink-0 border-r border-gray-500/25 ${isCurrentLine
                          ? "text-[#5b9cf6] font-semibold"
                          : "text-[#6B7280]"
                          }`}
                        style={{ letterSpacing: "0.2px" }}
                      >
                        {lineNum}
                      </span>
                      <span className="flex-1 min-w-0 whitespace-pre overflow-x-hidden" style={{ letterSpacing: "0.3px" }}>
                        {renderPineCodeTokens(line)}
                        {isCurrentLine && (
                          <span className="inline-block w-[2px] h-[14px] bg-[#5b9cf6] animate-pulse ml-1 align-middle" />
                        )}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="flex items-center min-h-[1.6em] py-[1.5px] px-1 rounded bg-white/[0.08] border-l-2 border-[#5b9cf6]">
                  <span
                    className="w-11 text-right pr-3 mr-3 select-none text-sm flex-shrink-0 border-r border-gray-500/25 text-[#5b9cf6] font-semibold"
                    style={{ letterSpacing: "0.2px" }}
                  >
                    1
                  </span>
                  <span className="flex-1 text-[#9CA3AF] font-mono italic flex items-center" style={{ letterSpacing: "0.3px" }}>
                    <span>
                      {generationStatus.message &&
                       generationStatus.message !== "idle" &&
                       generationStatus.message !== "Completed" &&
                       generationStatus.message !== "Script Validated Successfully!"
                        ? `// ${generationStatus.message}...`
                        : "// Initializing Pine Script v6 strategy..."}
                    </span>
                    <span className="inline-block w-[2px] h-[14px] bg-[#5b9cf6] animate-pulse ml-1 align-middle" />
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Main Center Content Column: Backtest results */}
          {hasBacktest && (!showCodeView || effectiveSplitView) && (
            <div className="flex-1 overflow-y-auto px-6 py-5 min-w-0">
              <div className="max-w-[780px] mx-auto pb-12">
                {/* STATE C: Compilation Error (Image 4: V3 · 10 Error: didn't compile) */}
                {isCompilationError ? (
                  <div className="py-2">
                    <div className="w-10 h-10 rounded-full bg-[#2a1316] border border-[#541f24] text-[#ef4444] font-bold text-lg flex items-center justify-center mb-4">
                      !
                    </div>

                    <h1 className="text-white text-[26px] font-bold tracking-tight mb-2.5">
                      We couldn&apos;t get this code to compile
                    </h1>

                    <p className="text-[#9ca3af] text-[13px] leading-relaxed max-w-[640px] mb-5">
                      PineGen wrote the code, but TradingView&apos;s compiler still found errors after 3 repair attempts. This usually happens when a request mixes features that don&apos;t work together in Pine Script v6.
                    </p>

                    {/* Errors Box */}
                    <div className="bg-[#12151b] border border-[#202530] rounded-[10px] p-4 max-w-[640px] mb-5">
                      <div className="text-[#6b7280] text-[11px] font-semibold uppercase tracking-wider mb-3">
                        Errors from the last attempt
                      </div>
                      <div className="space-y-2">
                        <div className="text-[#f87171] font-mono text-[12px] flex items-center gap-2">
                          <span className="text-[#ef4444] text-[11px] font-bold">✕</span>
                          <span>Line 24: Undeclared identifier &ldquo;trendEma&rdquo;</span>
                        </div>
                        <div className="text-[#f87171] font-mono text-[12px] flex items-center gap-2">
                          <span className="text-[#ef4444] text-[11px] font-bold">✕</span>
                          <span>Line 31: Cannot call &ldquo;strategy.exit&rdquo; with argument &ldquo;trail_offset&rdquo;=&ldquo;na&rdquo;</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 mb-5">
                      <button
                        type="button"
                        onClick={onRetry}
                        className="px-4 py-2 rounded-[6px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-[12px] transition-colors shadow-sm"
                      >
                        Try again
                      </button>
                      <button
                        type="button"
                        onClick={onSimplifyPrompt}
                        className="px-3.5 py-2 rounded-[6px] bg-[#161a22] hover:bg-[#1f242e] border border-[#232832] text-[#d1d5db] font-medium text-[12px] transition-colors"
                      >
                        Simplify my request
                      </button>
                      <button
                        type="button"
                        onClick={onShowCodeAnyway || (() => setShowCodeView(true))}
                        className="px-3.5 py-2 rounded-[6px] bg-[#161a22] hover:bg-[#1f242e] border border-[#232832] text-[#d1d5db] font-medium text-[12px] transition-colors"
                      >
                        Show the code anyway
                      </button>
                    </div>

                    <p className="text-[#6b7280] text-[11.5px]">
                      Tip: split big requests into smaller steps, e.g. add the trend filter first, then the trailing stop.
                    </p>
                  </div>
                ) : isZeroTrades ? (
                  /* STATE D: 0 Trades Partial (Image 5: V3 · 12 Partial: code ready, 0 trades) */
                  <div className="py-2">
                    <div className="w-10 h-10 rounded-full bg-[#2a2012] border border-[#523d1d] text-[#f59e0b] font-bold text-lg flex items-center justify-center mb-4">
                      !
                    </div>

                    <h1 className="text-white text-[26px] font-bold tracking-tight mb-2.5">
                      Your code is ready, but the backtest made 0 trades
                    </h1>

                    <p className="text-[#9ca3af] text-[13px] leading-relaxed max-w-[640px] mb-5">
                      The entry rules were never all true on the same candle on {marketInfo.symbol} {marketInfo.timeframe}. The code works; the conditions are just very strict.
                    </p>

                    {/* Most likely reason box */}
                    <div className="bg-[#12151b] border border-[#202530] rounded-[10px] p-4 max-w-[640px] mb-5">
                      <div className="text-[#6b7280] text-[11px] font-semibold uppercase tracking-wider mb-2.5">
                        Most likely reason
                      </div>
                      <div className="text-[#d1d5db] text-[12.5px] flex items-start gap-2.5">
                        <span className="text-[#f59e0b] font-bold text-[12px] flex-shrink-0 mt-0.5">?</span>
                        <span>The entry conditions were never all met at the same time on the historical data. Try loosening the filter rules.</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2.5 mb-5">
                      <button
                        type="button"
                        onClick={onLoosenRules}
                        className="px-4 py-2 rounded-[6px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-[12px] transition-colors shadow-sm"
                      >
                        Loosen the entry rules
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!effectiveCode) return;
                          onCopyCode(effectiveCode);
                        }}
                        disabled={!effectiveCode}
                        className={`px-3.5 py-2 rounded-[6px] border border-[#232832] font-medium text-[12px] transition-colors ${!effectiveCode
                          ? "bg-[#161a22] text-[#6b7280] opacity-50 cursor-not-allowed"
                          : "bg-[#161a22] hover:bg-[#1f242e] text-[#d1d5db]"
                          }`}
                      >
                        Copy code anyway
                      </button>
                      <button
                        type="button"
                        onClick={onExplainRules}
                        className="px-3.5 py-2 rounded-[6px] bg-[#161a22] hover:bg-[#1f242e] border border-[#232832] text-[#d1d5db] font-medium text-[12px] transition-colors"
                      >
                        Explain the rules
                      </button>
                    </div>

                    <p className="text-[#6b7280] text-[11.5px]">
                      You can still copy the code and test it on other symbols in TradingView.
                    </p>
                  </div>
                ) : (
                  /* STATE A & B: Normal Backtest Result (Image 2) & Viewing Older Version (Image 1) */
                  <>
                    {/* STATE B: Blue banner when viewing older version (Image 1) */}
                    {isOlderVersion && (
                      <div className="bg-[#131f37] border border-[#1e3a8a] rounded-[9px] px-3.5 py-3 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-[#1e3a8a] text-[#60a5fa] flex items-center justify-center flex-shrink-0">
                            <FiClock className="w-3 h-3" />
                          </div>
                          <span className="text-[12px] text-[#93c5fd] leading-snug">
                            You&apos;re viewing{" "}
                            <strong className="text-white font-semibold">
                              v{selectedVersionNumber} &middot; {getDisplayUserPrompt(activeVersionLabel) || `Version ${selectedVersionNumber}`}
                            </strong>
                            , an older version. Nothing changes until you restore it.
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={onRestoreVersion}
                            className="px-3 py-1.5 rounded-[6px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[11.5px] font-semibold transition-colors"
                          >
                            Restore v{selectedVersionNumber}
                          </button>
                          <button
                            type="button"
                            onClick={onBackToLatest}
                            className="px-3 py-1.5 rounded-[6px] bg-[#1a202c] hover:bg-[#252d3d] border border-[#2d3748] text-[#cbd5e1] text-[11.5px] font-medium transition-colors"
                          >
                            Back to latest
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Eyebrow */}
                    <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#717a8c] mb-1.5">
                      BACKTEST &middot; V{selectedVersionNumber} &middot; {marketInfo.symbol} &middot; {marketInfo.timeframe} &middot; {marketInfo.dateRange}
                    </div>

                    {/* Heading */}
                    <h1 className="text-[30px] font-bold text-white tracking-tight mb-6">
                      {isOlderVersion ? `Backtest result \u00b7 v${selectedVersionNumber}` : "Backtest result"}
                    </h1>

                    {/* Top 3 Metric Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-5">
                      {/* Total profit / loss */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className={`w-2 h-2 rounded-full inline-block flex-shrink-0 ${
                              pnlParsed.isNegative ? "bg-[#f87171]" : "bg-[#22c55e]"
                            }`}
                          />
                          <span className="text-xs font-medium text-[#8e95a2] truncate">
                            {pnlParsed.isNegative ? "Total loss" : "Total profit"}
                          </span>
                        </div>
                        <div
                          className={`text-2xl sm:text-[28px] lg:text-[32px] font-bold tracking-tight my-1 truncate ${pnlParsed.isNegative
                            ? "text-[#f87171]"
                            : !pnlParsed.isZero
                              ? "text-[#22c55e]"
                              : "text-white"
                            }`}
                          title={pnlParsed.display}
                        >
                          {pnlParsed.display}
                        </div>
                        <div className="text-xs text-[#717a8c] truncate">
                          {pnlParsed.sub}
                        </div>
                      </div>

                      {/* Win rate */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-2 h-2 rounded-full bg-[#f59e0b] inline-block flex-shrink-0" />
                          <span className="text-xs font-medium text-[#8e95a2] truncate">
                            Win rate
                          </span>
                        </div>
                        <div
                          className={`text-2xl sm:text-[28px] lg:text-[32px] font-bold tracking-tight my-1 truncate ${winRateParsed.isHigh
                            ? "text-[#fbbf24]"
                            : winRateParsed.isLow
                              ? "text-[#f59e0b]"
                              : "text-white"
                            }`}
                          title={winRateParsed.display}
                        >
                          {winRateParsed.display}
                        </div>
                        <div className="text-xs text-[#717a8c] truncate">
                          {winRateParsed.sub}
                        </div>
                      </div>

                      {/* Worst dip */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0 md:col-span-2 lg:col-span-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-2 h-2 rounded-full bg-[#ef4444] inline-block flex-shrink-0" />
                          <span className="text-xs font-medium text-[#8e95a2] truncate">
                            Worst dip
                          </span>
                        </div>
                        <div
                          className="text-2xl sm:text-[28px] lg:text-[32px] font-bold tracking-tight text-[#f87171] my-1 truncate"
                          title={worstDipParsed.display}
                        >
                          {worstDipParsed.display}
                        </div>
                        <div className="text-xs text-[#717a8c] truncate">
                          {worstDipParsed.sub}
                        </div>
                      </div>
                    </div>

                    {/* Trading Costs Warning Banner */}
                    {!strategyParams.hasTradingCosts ? (
                      <div className="bg-[#18140c] border border-[#382b13] rounded-xl p-3.5 px-4 mb-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <FiAlertTriangle className="w-3.5 h-3.5 text-[#f59e0b] flex-shrink-0" />
                            <span className="text-xs font-bold text-[#f59e0b]">
                              This backtest ignores trading costs
                            </span>
                            <span className="text-xs text-[#9ca3af] ml-1">
                              Profits look bigger than real trading.
                            </span>
                          </div>

                          {!showCustomCostInputs && (
                            <div className="flex items-center gap-2.5 flex-shrink-0">
                              <button
                                type="button"
                                onClick={handleRerunSuggestedCosts}
                                disabled={isGenerating}
                                className="px-3.5 py-1.5 rounded-lg bg-[#241c10] hover:bg-[#2e2313] border border-[#4d3a17] text-[#fbbf24] hover:text-[#fde68a] text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
                              >
                                {isGenerating ? "Re-running..." : "Re-run with realistic costs"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowCustomCostInputs(true)}
                                disabled={isGenerating}
                                className="text-xs text-[#8e95a2] hover:text-[#cbd5e1] underline underline-offset-2 transition-colors"
                              >
                                Set my own costs
                              </button>
                            </div>
                          )}
                        </div>

                        {showCustomCostInputs ? (
                          <div className="mt-3 pt-3 border-t border-[#3d2e13]">
                            <div className="text-[11.5px] font-medium text-[#f59e0b] mb-2.5 flex items-center justify-between">
                              <span>Configure custom trading costs</span>
                              <span className="text-[10.5px] text-[#9ca3af]">Applied to simulated orders</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                              {/* Commission Input */}
                              <div>
                                <label className="block text-[11px] font-medium text-[#c4c9d4] mb-1">
                                  Commission
                                </label>
                                <div className="flex rounded-[6px] overflow-hidden border border-[#3d2e13] focus-within:border-[#f59e0b] bg-[#12151b]">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={customCommission}
                                    onChange={(e) => setCustomCommission(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleApplyCustomCosts();
                                      }
                                    }}
                                    placeholder="0.1"
                                    className="w-full bg-transparent px-2.5 py-1.5 text-[12px] font-mono text-white focus:outline-none"
                                  />
                                  <div className="flex bg-[#1a1f29] border-l border-[#3d2e13]">
                                    <button
                                      type="button"
                                      onClick={() => setCommissionType("percent")}
                                      className={`px-2 py-1 text-[11px] font-semibold transition-colors ${commissionType === "percent"
                                        ? "bg-[#d97706] text-white"
                                        : "text-[#8e95a2] hover:text-white"
                                        }`}
                                    >
                                      %
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCommissionType("cash")}
                                      className={`px-2 py-1 text-[11px] font-semibold transition-colors ${commissionType === "cash"
                                        ? "bg-[#d97706] text-white"
                                        : "text-[#8e95a2] hover:text-white"
                                        }`}
                                    >
                                      $
                                    </button>
                                  </div>
                                </div>
                                <span className="text-[10px] text-[#8e95a2] mt-1 block">
                                  {commissionType === "percent" ? "Percentage of trade value (e.g. 0.1%)" : "Fixed cash per order (e.g. $1)"}
                                </span>
                              </div>

                              {/* Slippage Input */}
                              <div>
                                <label className="block text-[11px] font-medium text-[#c4c9d4] mb-1">
                                  Slippage
                                </label>
                                <div className="flex items-center rounded-[6px] border border-[#3d2e13] focus-within:border-[#f59e0b] bg-[#12151b] px-2.5 py-1.5">
                                  <input
                                    type="number"
                                    step="1"
                                    min="0"
                                    max="100"
                                    value={customSlippage}
                                    onChange={(e) => setCustomSlippage(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleApplyCustomCosts();
                                      }
                                    }}
                                    placeholder="1"
                                    className="w-full bg-transparent text-[12px] font-mono text-white focus:outline-none"
                                  />
                                  <span className="text-[11px] text-[#7c828f] font-mono pl-1 select-none">
                                    ticks
                                  </span>
                                </div>
                                <span className="text-[10px] text-[#8e95a2] mt-1 block">
                                  Market order execution buffer (1 tick = min price move)
                                </span>
                              </div>
                            </div>

                            {/* Quick Presets */}
                            <div className="flex items-center gap-1.5 flex-wrap mb-3">
                              <span className="text-[10.5px] text-[#8e95a2] mr-1">Presets:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.1");
                                  setCommissionType("percent");
                                  setCustomSlippage("1");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#1e232d] hover:bg-[#282f3d] text-[10.5px] text-[#d1d5db] transition-colors"
                              >
                                Standard (0.1% / 1 tick)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.04");
                                  setCommissionType("percent");
                                  setCustomSlippage("1");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#1e232d] hover:bg-[#282f3d] text-[10.5px] text-[#d1d5db] transition-colors"
                              >
                                Low-fee / Maker (0.04% / 1 tick)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.02");
                                  setCommissionType("percent");
                                  setCustomSlippage("2");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#1e232d] hover:bg-[#282f3d] text-[10.5px] text-[#d1d5db] transition-colors"
                              >
                                Forex / Stocks (0.02% / 2 ticks)
                              </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleApplyCustomCosts}
                                disabled={isGenerating}
                                className="px-3.5 py-1.5 rounded-[6px] bg-transparent hover:bg-[#d97706]/10 border border-[#d97706] text-[#f59e0b] hover:text-[#fbbf24] font-semibold text-[11.5px] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isGenerating ? "Re-running in chat..." : "Re-run with custom costs"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowCustomCostInputs(false)}
                                className="px-3 py-1.5 rounded-[6px] bg-[#161a22] hover:bg-[#1f242e] border border-[#232832] text-[#d1d5db] font-medium text-[11.5px] transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="bg-[#0e2017] border border-[#1b3d2b] rounded-[10px] p-4 mb-5">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2 text-[#22c55e] font-semibold text-[12px]">
                            <span>&#10003;</span>
                            <span>Realistic trading costs included ({strategyParams.commissionText} commission, {strategyParams.slippageText} slippage)</span>
                          </div>
                          <div className="text-[11px] font-mono text-[#8e95a2]">
                            Start {strategyParams.initialCapital} &middot; {strategyParams.qtyDescription}
                          </div>
                        </div>
                        <p className="text-[11.5px] text-[#d1fae5] mb-2.5 leading-relaxed">
                          Estimated net performance with standard exchange commission and slippage applied.
                          {baselineWithoutCosts && (
                            <span className="ml-1 text-white/90 font-medium">
                              (Profit was {baselineWithoutCosts} without costs)
                            </span>
                          )}
                        </p>

                        {showCustomCostInputs ? (
                          <div className="mt-3 pt-3 border-t border-[#1b3d2b]">
                            <div className="text-[11.5px] font-medium text-[#22c55e] mb-2.5 flex items-center justify-between">
                              <span>Adjust trading costs</span>
                              <span className="text-[10.5px] text-[#86efac]">Applied to simulated orders</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                              {/* Commission Input */}
                              <div>
                                <label className="block text-[11px] font-medium text-[#c4c9d4] mb-1">
                                  Commission
                                </label>
                                <div className="flex rounded-[6px] overflow-hidden border border-[#24523a] focus-within:border-[#22c55e] bg-[#12151b]">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={customCommission}
                                    onChange={(e) => setCustomCommission(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleApplyCustomCosts();
                                      }
                                    }}
                                    placeholder="0.1"
                                    className="w-full bg-transparent px-2.5 py-1.5 text-[12px] font-mono text-white focus:outline-none"
                                  />
                                  <div className="flex bg-[#1a1f29] border-l border-[#24523a]">
                                    <button
                                      type="button"
                                      onClick={() => setCommissionType("percent")}
                                      className={`px-2 py-1 text-[11px] font-semibold transition-colors ${commissionType === "percent"
                                        ? "bg-[#16a34a] text-white"
                                        : "text-[#8e95a2] hover:text-white"
                                        }`}
                                    >
                                      %
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCommissionType("cash")}
                                      className={`px-2 py-1 text-[11px] font-semibold transition-colors ${commissionType === "cash"
                                        ? "bg-[#16a34a] text-white"
                                        : "text-[#8e95a2] hover:text-white"
                                        }`}
                                    >
                                      $
                                    </button>
                                  </div>
                                </div>
                                <span className="text-[10px] text-[#86efac] mt-1 block">
                                  {commissionType === "percent" ? "Percentage of trade value (e.g. 0.1%)" : "Fixed cash per order (e.g. $1)"}
                                </span>
                              </div>

                              {/* Slippage Input */}
                              <div>
                                <label className="block text-[11px] font-medium text-[#c4c9d4] mb-1">
                                  Slippage
                                </label>
                                <div className="flex items-center rounded-[6px] border border-[#24523a] focus-within:border-[#22c55e] bg-[#12151b] px-2.5 py-1.5">
                                  <input
                                    type="number"
                                    step="1"
                                    min="0"
                                    max="100"
                                    value={customSlippage}
                                    onChange={(e) => setCustomSlippage(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleApplyCustomCosts();
                                      }
                                    }}
                                    placeholder="1"
                                    className="w-full bg-transparent text-[12px] font-mono text-white focus:outline-none"
                                  />
                                  <span className="text-[11px] text-[#86efac] font-mono pl-1 select-none">
                                    ticks
                                  </span>
                                </div>
                                <span className="text-[10px] text-[#86efac] mt-1 block">
                                  Market order execution buffer
                                </span>
                              </div>
                            </div>

                            {/* Presets */}
                            <div className="flex items-center gap-1.5 flex-wrap mb-3">
                              <span className="text-[10.5px] text-[#8e95a2] mr-1">Presets:</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.1");
                                  setCommissionType("percent");
                                  setCustomSlippage("1");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#16291e] hover:bg-[#1d3d2c] border border-[#24523a] text-[10.5px] text-[#d1fae5] transition-colors"
                              >
                                Standard (0.1% / 1 tick)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.04");
                                  setCommissionType("percent");
                                  setCustomSlippage("1");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#16291e] hover:bg-[#1d3d2c] border border-[#24523a] text-[10.5px] text-[#d1fae5] transition-colors"
                              >
                                Low-fee / Maker (0.04% / 1 tick)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomCommission("0.02");
                                  setCommissionType("percent");
                                  setCustomSlippage("2");
                                }}
                                className="px-2 py-0.5 rounded-[4px] bg-[#16291e] hover:bg-[#1d3d2c] border border-[#24523a] text-[10.5px] text-[#d1fae5] transition-colors"
                              >
                                Forex / Stocks (0.02% / 2 ticks)
                              </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleApplyCustomCosts}
                                disabled={isGenerating}
                                className="px-3.5 py-1.5 rounded-[6px] bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-[11.5px] transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isGenerating ? "Re-running in chat..." : "Re-run with custom costs"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowCustomCostInputs(false)}
                                className="px-3 py-1.5 rounded-[6px] bg-[#132d20] hover:bg-[#1a3d2b] border border-[#24523a] text-[#d1fae5] font-medium text-[11.5px] transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowCustomCostInputs(true)}
                              disabled={isGenerating}
                              className="px-3 py-1.5 rounded-[6px] bg-[#132d20] hover:bg-[#1a3d2b] border border-[#24523a] text-[#d1fae5] font-medium text-[11px] transition-colors disabled:opacity-50"
                            >
                              Set my own costs
                            </button>
                            <button
                              type="button"
                              onClick={handleRerunWithoutCosts}
                              disabled={isGenerating}
                              className="px-3 py-1.5 rounded-[6px] bg-[#161a22] hover:bg-[#1f242e] border border-[#232832] text-[#d1d5db] font-medium text-[11px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isGenerating ? "Re-running in chat..." : "Show result without costs"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons Row */}
                    <div className="flex items-center gap-3 mb-5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!effectiveCode) return;
                          onCopyCode(effectiveCode);
                          setShowCopyGuide(true);
                        }}
                        disabled={!effectiveCode}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-xs transition-all shadow-[0_4px_24px_rgba(37,99,235,0.45)] ${!effectiveCode
                          ? "bg-[#1e293b] text-[#64748b] opacity-60 cursor-not-allowed"
                          : "bg-[#2563eb] hover:bg-[#1d4ed8]"
                          }`}
                      >
                        {codeCopied ? (
                          <FiCheck className="w-3.5 h-3.5" />
                        ) : null}
                        <span>Copy code for TradingView</span>
                      </button>

                      {onOpenOptimizer && (
                        <button
                          type="button"
                          onClick={onOpenOptimizer}
                          disabled={isGenerating || !effectiveCode}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#161922] hover:bg-[#1e2330] border border-[#232836] hover:border-[#3b82f6]/50 text-white hover:text-[#93c5fd] font-medium text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Optimize strategy parameters"
                        >
                          <svg
                            className="w-3.5 h-3.5 text-[#60a5fa]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="17 1 21 5 17 9"></polyline>
                            <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                            <polyline points="7 23 3 19 7 15"></polyline>
                            <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                          </svg>
                          <span>Optimize</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowAllResults((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#161922] hover:bg-[#1e2330] border border-[#232836] text-white font-medium text-xs transition-colors"
                      >
                        <span>{showAllResults ? "Fewer details" : "All 6 results"}</span>
                        <span className="text-[10px] text-[#8e95a2]">
                          {showAllResults ? "\u25b4" : "\u25be"}
                        </span>
                      </button>
                    </div>

                    {/* Expanded 3 Cards (Profit factor, Total trades, Max drawdown) */}
                    {showAllResults && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-5">
                        <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0">
                          <div className="text-xs font-medium text-[#8e95a2] truncate">
                            Profit factor
                          </div>
                          <div className={`text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight ${profitFactorParsed.color} my-1 truncate`}>
                            {profitFactorParsed.display}
                          </div>
                          <div className="text-xs text-[#717a8c] truncate">
                            {profitFactorParsed.sub}
                          </div>
                        </div>

                        <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0">
                          <div className="text-xs font-medium text-[#8e95a2] truncate">
                            Total trades
                          </div>
                          <div className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-white my-1 truncate">
                            {overview?.total_trades || "-"}
                          </div>
                          <div className="text-xs text-[#717a8c] truncate">
                            {overview?.total_trades && overview.total_trades !== "-" ? "total closed trades" : ""}
                          </div>
                        </div>

                        <div className="p-4 sm:p-5 rounded-2xl bg-[#161922] border border-[#232836] shadow-[0_4px_24px_rgba(0,0,0,0.35)] min-w-0 md:col-span-2 lg:col-span-1">
                          <div className="text-xs font-medium text-[#8e95a2]">
                            Profitable trades
                          </div>
                          <div className="text-[26px] font-bold tracking-tight text-white my-1">
                            {overview?.profitable_trades_fraction ||
                              (overview?.win_rate && overview?.total_trades && overview.total_trades !== "-"
                                ? `${Math.round((parseFloat(overview.win_rate) / 100) * parseInt(overview.total_trades, 10))}/${overview.total_trades}`
                                : "-")}
                          </div>
                          <div className="text-xs text-[#717a8c]">
                            {overview?.profitable_trades_fraction ? "winning / total trades" : "trades closed in profit"}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* "Trades on chart" Preview Card */}
                    <div className="bg-[#161922] border border-[#232836] rounded-2xl p-5 mb-5 shadow-[0_4px_24px_rgba(0,0,0,0.35)]">
                      <div className="flex items-center justify-between mb-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">
                            Trades on chart
                          </span>
                          <span className="text-xs font-mono text-[#8e95a2] ml-1">
                            {marketInfo.symbol} &middot; {marketInfo.timeframe}
                          </span>
                        </div>

                        {selectedMessage?.image_url && (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedMessage?.image_url) {
                                setZoomedImage(selectedMessage.image_url);
                              }
                            }}
                            className="text-xs font-medium text-[#93c5fd] hover:text-white transition-colors cursor-pointer"
                          >
                            Enlarge
                          </button>
                        )}
                      </div>

                      {/* Chart SVG */}
                      <div className="w-full rounded-xl bg-[#101319] border border-[#1c202a] overflow-hidden">
                        {selectedMessage?.image_url ? (
                          <div
                            className="w-full max-h-[220px] overflow-hidden cursor-zoom-in"
                            onClick={() => setZoomedImage(selectedMessage.image_url || null)}
                          >
                            <img
                              src={selectedMessage.image_url}
                              alt="Trades on chart"
                              className="w-full object-cover"
                              style={{
                                clipPath: "inset(28px 0 28px 0)",
                                marginTop: "-18px",
                                marginBottom: "-18px",
                              }}
                            />
                          </div>
                        ) : (
                          <svg
                            viewBox="0 0 590 190"
                            className="w-full h-[185px] block select-none"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            {/* Grid Lines */}
                            <line x1="0" y1="38" x2="590" y2="38" stroke="#181c24" strokeWidth="1" />
                            <line x1="0" y1="76" x2="590" y2="76" stroke="#181c24" strokeWidth="1" />
                            <line x1="0" y1="114" x2="590" y2="114" stroke="#181c24" strokeWidth="1" />
                            <line x1="0" y1="152" x2="590" y2="152" stroke="#181c24" strokeWidth="1" />

                            {/* Candlesticks */}
                            {CANDLES.map((c, idx) => {
                              const color = c.bull ? "#2dd4bf" : "#f87171";
                              const top = Math.min(c.o, c.c);
                              const height = Math.max(2, Math.abs(c.c - c.o));
                              return (
                                <g key={idx}>
                                  <line
                                    x1={c.x}
                                    y1={c.h}
                                    x2={c.x}
                                    y2={c.l}
                                    stroke={color}
                                    strokeWidth="1"
                                  />
                                  <rect
                                    x={c.x - 2.5}
                                    y={top}
                                    width="5"
                                    height={height}
                                    fill={color}
                                  />
                                  {c.buy && (
                                    <polygon
                                      points={`${c.x},${c.l + 10} ${c.x - 3.5},${c.l + 16} ${c.x + 3.5},${c.l + 16}`}
                                      fill="#22c55e"
                                    />
                                  )}
                                  {c.sell && (
                                    <polygon
                                      points={`${c.x},${c.h - 10} ${c.x - 3.5},${c.h - 16} ${c.x + 3.5},${c.h - 16}`}
                                      fill="#ef4444"
                                    />
                                  )}
                                </g>
                              );
                            })}

                            {/* Moving Average 1 (Fast EMA - Blue) */}
                            <path
                              d="M 12 125 Q 120 160 240 162 T 380 115 T 576 60"
                              stroke="#38bdf8"
                              strokeWidth="1.8"
                              fill="none"
                            />

                            {/* Moving Average 2 (Slow EMA - Yellow/Gold) */}
                            <path
                              d="M 12 120 Q 150 148 270 156 T 430 110 T 576 72"
                              stroke="#facc15"
                              strokeWidth="1.8"
                              fill="none"
                            />
                          </svg>
                        )}
                      </div>
                    </div>

                    {/* "Before you trade it" Section */}
                    <div className="bg-[#13161c] border border-[#1f242d] rounded-[10px] p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[13px] font-bold text-white">
                            Before you trade it
                          </span>
                          <span className="text-[11.5px] text-[#6b7280]">
                            Automatic checks on your code and results
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold ${toReviewCount > 0 ? "text-[#f59e0b]" : "text-[#22c55e]"
                            }`}
                        >
                          {toReviewCount > 0
                            ? `${toReviewCount} to review`
                            : "All checks passed \u2713"}
                        </span>
                      </div>

                      <div className="divide-y divide-[#1f242d]">
                        {displayedChecks.map((chk) => (
                          <div key={chk.id} className="py-2.5 flex items-start gap-2.5">
                            {chk.passed ? (
                              <span className="w-4 h-4 rounded-full bg-[#0e2017] border border-[#1b3d2b] text-[#22c55e] text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                                &#10003;
                              </span>
                            ) : (
                              <span className="w-4 h-4 rounded-full bg-[#261d0f] border border-[#4d3a1c] text-[#f59e0b] text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                                !
                              </span>
                            )}
                            <div>
                              <div className="text-[12px] font-semibold text-white">
                                {chk.title}
                              </div>
                              <div className="text-[11.5px] text-[#8e95a2] mt-0.5 leading-relaxed">
                                {chk.description}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2.5 mt-2 border-t border-[#1f242d]">
                        <button
                          type="button"
                          onClick={() => setShowAllChecks((prev) => !prev)}
                          className="text-[11.5px] font-medium text-[#d1d5db] hover:text-white transition-colors mb-2 block"
                        >
                          {showAllChecks
                            ? "Hide extra checks \u25b4"
                            : `Show all ${beforeYouTradeChecks.length} checks \u25be`}
                        </button>
                        <div className="text-[10.5px] text-[#6b7280]">
                          Backtests show past performance only. This is not financial advice.
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* STATE E: Code Panel (Full Workspace or Split View) */}
          {(showCodeView || !hasBacktest) && (
            <div
              className={`${effectiveSplitView
                ? "w-[420px] lg:w-[480px] xl:w-[540px] flex-shrink-0 border-l border-[#1f242d]"
                : "flex-1 min-w-0"
                } bg-[#111419] flex flex-col h-full min-h-0 z-20`}
            >
              {/* Header */}
              <div className="h-[46px] px-4 flex items-center justify-between border-b border-[#1f242d] flex-shrink-0 bg-[#111419]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 uppercase tracking-wider text-xs text-[#9ca3af] bg-[#181c23] px-2 py-1 rounded border border-[#262b35]">
                    Pine Script
                  </span>
                  <span className="font-mono text-sm font-semibold text-white truncate">
                    {codeLines.length > 0 ? filename : "Workspace"}
                  </span>
                  {codeLines.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#15452B] border border-[#00C950]/35 text-[#00C950] text-[10px] font-mono flex-shrink-0 font-medium">
                      v6 &#10003;
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {onOpenOptimizer && codeLines.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenOptimizer}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#1e293b]/90 border border-[#3b82f6]/40 text-[#60a5fa] hover:text-[#93c5fd] hover:border-[#3b82f6]/70 transition-all duration-300 font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Optimize strategy parameters"
                    >
                      <svg
                        className="w-3.5 h-3.5 text-[#60a5fa]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="17 1 21 5 17 9"></polyline>
                        <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                        <polyline points="7 23 3 19 7 15"></polyline>
                        <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                      </svg>
                      <span>Optimize</span>
                    </button>
                  )}
                  {codeLines.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onCopyCode(effectiveCode)}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 backdrop-blur-xl border border-white/10 text-white/90 hover:bg-white/10 hover:border-white/20 hover:text-white transition-all duration-300"
                    >
                      {codeCopied ? (
                        <FiCheck className="w-3.5 h-3.5 text-[#00C950]" />
                      ) : (
                        <FiCopy className="w-3.5 h-3.5" />
                      )}
                      <span className="font-medium">
                        {codeCopied ? "Copied!" : "Copy"}
                      </span>
                    </button>
                  )}
                  {hasBacktest && (
                    <button
                      type="button"
                      onClick={() => setShowCodeView(false)}
                      className="w-7 h-7 rounded hover:bg-white/10 text-[#8e95a2] hover:text-white flex items-center justify-center transition-colors"
                      title="Close code view"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-bar */}
              {codeLines.length > 0 && (
                <div className="px-4 py-1.5 border-b border-[#1f242d] bg-[#14171f] text-[#8e95a2] text-xs flex items-center gap-1.5 flex-shrink-0">
                  <span className="w-3.5 h-3.5 rounded-full border border-[#8e95a2]/60 text-[9px] flex items-center justify-center font-mono">
                    i
                  </span>
                  <span>Click or highlight any line to explain it</span>
                </div>
              )}

              {/* Viewing Older Version Banner in Code View */}
              {isOlderVersion && (
                <div className="mx-4 mt-3 mb-1 bg-[#1c1917] border border-[#292524] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs text-[#d6d3d1]">
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-semibold">Viewing older version (v{selectedVersionNumber})</span>
                    <span className="text-[#a8a29e] hidden sm:inline">&middot; This is not your latest code</span>
                  </div>
                  {onBackToLatest && (
                    <button
                      type="button"
                      onClick={onBackToLatest}
                      className="px-2.5 py-1 rounded-md bg-[#292524] hover:bg-[#35302d] text-white text-[11px] font-medium transition-colors"
                    >
                      Back to latest
                    </button>
                  )}
                </div>
              )}

              {/* Compiled & Ready to Use Banner */}
              {codeLines.length > 0 &&
                selectedMessage?.code &&
                !isGenerating &&
                selectedMessage?.compiled !== false &&
                !isCompilationError &&
                !isOlderVersion && (
                  <div className="mx-4 mt-4 mb-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border border-[#00C950]/35 bg-[#1A2422] px-4 py-2.5">
                    <div
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#15452B]"
                      aria-hidden
                    >
                      <FiCheck
                        className="h-3.5 w-3.5 text-[#00C950]"
                        strokeWidth={2.5}
                      />
                    </div>
                    <span className="text-[14px] font-semibold leading-none text-[#00C950]">
                      Compiled & Ready to Use
                    </span>
                    <span className="hidden min-w-0 flex-1 text-[13px] leading-snug text-[#979C9C] sm:block">
                      &mdash; This Pine Script code has been successfully compiled with no errors.
                    </span>
                  </div>
                )}

              {/* Code Lines Body */}
              <div
                ref={codeScrollContainerRef}
                onMouseUp={handleCodeContainerMouseUp}
                className={`flex-1 min-h-0 overflow-y-auto overflow-x-auto ${effectiveSplitView ? "p-3" : "p-4 md:p-6"
                  } font-mono text-sm leading-[1.6] bg-[#111419] text-[#F1F5F9] select-text relative`}
              >
                <div className="min-w-full w-max pr-12 pb-8">
                  {/* Popover */}
                  {popoverPosition && codeToExplain && (
                    <div
                      ref={popoverRef}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        top: `${popoverPosition.top}px`,
                        left: `${popoverPosition.left}px`,
                        transform: popoverPosition.placeBelow
                          ? "translate(-50%, 0)"
                          : "translate(-50%, -100%)",
                      }}
                      className="absolute z-30 flex items-center gap-1.5 p-1 rounded-[7px] bg-[#161b24] border border-[#2b3548] shadow-xl shadow-black/80"
                    >
                      {/* Arrow */}
                      {popoverPosition.placeBelow ? (
                        <div className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#161b24] border-l border-t border-[#2b3548]" />
                      ) : (
                        <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-[#161b24] border-r border-b border-[#2b3548]" />
                      )}

                      <button
                        type="button"
                        onClick={handleExplainClick}
                        disabled={assistantLoading}
                        className={`relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-[#2563eb] text-white text-[11.5px] font-medium transition-all shadow-sm ${assistantLoading
                          ? "opacity-60 cursor-not-allowed"
                          : "hover:bg-[#1d4ed8] active:scale-95"
                          }`}
                        title="Explain this code in chat"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#93c5fd]" />
                        <span>Explain</span>
                      </button>
                    </div>
                  )}

                  {codeLines.length === 0 ? (
                    assistantLoading ||
                    sendButtonState === "generating" ||
                    sendButtonState === "compiling" ||
                    (generationStatus.stage !== "idle" && generationStatus.stage !== "error") ? (
                      <div className="py-20 px-6 text-center flex flex-col items-center justify-center max-w-[460px] mx-auto text-[#6b7280]">
                        <div className="w-11 h-11 rounded-full bg-[#161a22] border border-[#232834] flex items-center justify-center mb-3.5 text-[#5b9cf6]">
                          <span className="w-4 h-4 border-2 border-[#5b9cf6] border-t-transparent rounded-full animate-spin" />
                        </div>
                        <div className="text-[13.5px] font-semibold text-white mb-1.5">
                          {isExplain ? "Thinking & explaining..." : "Thinking & generating..."}
                        </div>
                        <p className="text-[12px] text-[#8e95a2] leading-relaxed">
                          {generationStatus.message && generationStatus.message !== "idle"
                            ? generationStatus.message
                            : isExplain
                              ? "Analyzing strategy..."
                              : "Preparing code..."}
                        </p>
                      </div>
                    ) : (
                      <div className="py-20 px-6 text-center flex flex-col items-center justify-center max-w-[460px] mx-auto text-[#6b7280]">
                        <div className="w-11 h-11 rounded-full bg-[#161a22] border border-[#232834] flex items-center justify-center mb-3.5 text-[#9ca3af]">
                          <FiCode className="w-5 h-5" />
                        </div>
                        <div className="text-[13.5px] font-semibold text-white mb-1.5">
                          No Pine Script code for this response
                        </div>
                        <p className="text-[12px] text-[#8e95a2] leading-relaxed">
                          This response is a conversation or explanation. When you ask to generate or update a strategy, the compiled code and backtest results will appear here.
                        </p>
                      </div>
                    )
                  ) : (
                    codeLines.map((line, idx) => {
                      const isHighlighted = selectedLineIdx === idx;
                      return (
                        <div
                          key={idx}
                          onClick={(e) => handleLineClick(idx, line, e)}
                          className={`flex py-[1.5px] px-1 rounded transition-colors group cursor-pointer ${isHighlighted
                            ? "bg-white/[0.08] border-l-2 border-[#5b9cf6] shadow-sm"
                            : "hover:bg-white/[0.03]"
                            }`}
                        >
                          <span
                            className={`w-11 text-right pr-3 mr-3 select-none text-sm flex-shrink-0 border-r border-gray-500/25 ${isHighlighted
                              ? "text-[#5b9cf6] font-semibold"
                              : "text-[#6B7280] group-hover:text-[#9CA3AF]"
                              }`}
                            style={{ letterSpacing: "0.2px" }}
                          >
                            {idx + 1}
                          </span>
                          <span
                            className="whitespace-pre"
                            style={{ letterSpacing: "0.3px" }}
                          >
                            {renderPineCodeTokens(line)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TradingView Copy Guide Modal (Slide-up drawer) */}
          {showCopyGuide && (
            <div className="absolute bottom-3 left-6 right-6 max-w-[620px] mx-auto bg-[#13161c] border border-[#242934] rounded-[11px] shadow-2xl z-50 text-left overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1f242d] flex items-center justify-between">
                <div className="text-[12.5px] font-semibold text-white">
                  How to add this code to TradingView
                </div>
                <button
                  type="button"
                  onClick={() => setShowCopyGuide(false)}
                  className="text-[#8e95a2] hover:text-white p-1"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5">
                {/* Code copied confirmation badge */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#00C950]/10 border border-[#00C950]/25 text-[#00C950] text-xs font-semibold">
                  <FiCheck className="w-4 h-4 flex-shrink-0" />
                  <span>Code copied to clipboard! Paste it into TradingView below:</span>
                </div>

                {/* Step 1 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1e2533] text-[#6094ff] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                    1
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-white">
                      Open the Pine Editor
                    </div>
                    <div className="text-[11.5px] text-[#8e95a2] mt-0.5">
                      In TradingView, open a chart and click <strong className="text-white">Pine Editor</strong> at the bottom.
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1e2533] text-[#6094ff] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                    2
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-white">
                      Replace the code
                    </div>
                    <div className="text-[11.5px] text-[#8e95a2] mt-0.5">
                      Select everything in the editor (Ctrl+A or &#8984;A) and paste (Ctrl+V or &#8984;V).
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1e2533] text-[#6094ff] text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                    3
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-white">
                      Click &ldquo;Add to chart&rdquo;
                    </div>
                    <div className="text-[11.5px] text-[#8e95a2] mt-0.5">
                      Your strategy appears on the chart. Open <strong className="text-white">Strategy Tester</strong> to see results on any symbol.
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-3.5 pt-1 flex items-center justify-between">
                <a
                  href="https://www.tradingview.com/chart/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[6px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-[11.5px] transition-colors"
                >
                  <span>Open TradingView</span>
                  <FiExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      localStorage.setItem("hideTradingViewCopyGuide", "true");
                    }
                    setShowCopyGuide(false);
                  }}
                  className="text-[11px] text-[#8e95a2] hover:text-white transition-colors"
                >
                  Don&apos;t show again
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
