/**
 * pipelineFixtures.ts
 *
 * Fixture data for the Pipeline Stage Preview / QA mode.
 * ONE realistic dataset per pipeline node, keyed by node ID.
 *
 * THIS MODULE IS ONLY LOADED FOR QA / TEST ACCOUNTS.
 *  It must never trigger real API calls, writes, or side effects.
 */

import type { GenerationStatus, ChatMessage, Chat } from "../../types/chat";
import type {
  StreamRequirementData,
  StreamValidatedRequirement,
} from "../../types/aiStream";

// ─── Shared sample Pine Script ─────────────────────────────────────────────
const SAMPLE_PINE_SCRIPT = `//@version=6
strategy("EMA Crossover Strategy", overlay=true, default_qty_type=strategy.percent_of_equity, default_qty_value=10)

// ── Inputs ────────────────────────────────────────────────────────────────
fastLen   = input.int(9,  title="Fast EMA Length", minval=1)
slowLen   = input.int(21, title="Slow EMA Length", minval=1)
atrMult   = input.float(1.5, title="ATR Multiplier (Stop)", step=0.1)
riskReward = input.float(2.0, title="Risk/Reward Ratio",   step=0.1)

// ── Indicators ────────────────────────────────────────────────────────────
fastEma = ta.ema(close, fastLen)
slowEma = ta.ema(close, slowLen)
atr     = ta.atr(14)

// ── Signals ───────────────────────────────────────────────────────────────
bullCross = ta.crossover(fastEma,  slowEma)
bearCross = ta.crossunder(fastEma, slowEma)

// ── Orders ────────────────────────────────────────────────────────────────
if bullCross
    stopLoss   = close - atr * atrMult
    takeProfit = close + (close - stopLoss) * riskReward
    strategy.entry("Long", strategy.long)
    strategy.exit("Exit Long", "Long", stop=stopLoss, limit=takeProfit)

if bearCross
    strategy.close("Long")

// ── Plots ─────────────────────────────────────────────────────────────────
plot(fastEma, color=color.new(color.teal,   0), linewidth=2, title="Fast EMA")
plot(slowEma, color=color.new(color.orange, 0), linewidth=2, title="Slow EMA")
plotshape(bullCross, style=shape.triangleup,   size=size.small, color=color.teal,   location=location.belowbar, title="Buy")
plotshape(bearCross, style=shape.triangledown, size=size.small, color=color.orange, location=location.abovebar, title="Sell")
`;

// ─── Sample requirements (used for validating_requirements nodes) ──────────
const SAMPLE_REQUIREMENTS: StreamRequirementData[] = [
  {
    requirement: "Implement EMA crossover logic for signal generation",
    priority: "high",
  },
  {
    requirement: "Add ATR-based dynamic stop loss calculation",
    priority: "high",
  },
  {
    requirement: "Support configurable risk/reward ratio via user input",
    priority: "medium",
  },
  {
    requirement: "Overlay EMA lines on the price chart with distinct colors",
    priority: "medium",
  },
  {
    requirement: "Display entry/exit markers using plotshape()",
    priority: "low",
  },
  {
    requirement: "Ensure strategy executes only on confirmed bar close",
    priority: "low",
  },
];

// ─── Sample validated checklist (repair mode) ─────────────────────────────
const SAMPLE_VALIDATED_CHECKLISTS: StreamValidatedRequirement[] = [
  {
    requirement: "EMA crossover signal generation",
    description: "Fast and slow EMA lines should cross to trigger entries",
    priority: "high",
    checklist: [
      {
        item: "ta.crossover() used for bullish signal",
        checked: true,
        score: 1,
      },
      {
        item: "ta.crossunder() used for bearish signal",
        checked: true,
        score: 1,
      },
      { item: "Both EMAs plotted on the chart", checked: true, score: 1 },
    ],
  },
  {
    requirement: "ATR-based stop loss",
    description: "Stop loss should be calculated using the Average True Range",
    priority: "high",
    checklist: [
      { item: "ta.atr(14) calculated correctly", checked: true, score: 1 },
      {
        item: "Stop distance = close - atr * multiplier",
        checked: false,
        score: 0,
      },
      { item: "Take profit uses risk/reward ratio", checked: true, score: 1 },
    ],
  },
  {
    requirement: "User-configurable parameters",
    description: "All key parameters exposed via input.int / input.float",
    priority: "medium",
    checklist: [
      { item: "fastLen input present", checked: true, score: 1 },
      { item: "slowLen input present", checked: true, score: 1 },
      { item: "atrMult input present", checked: true, score: 1 },
      { item: "riskReward input present", checked: false, score: 0 },
    ],
  },
];

// ─── Helper - build a minimal mock Chat ───────────────────────────────────
function mockChat(overrides: Partial<ChatMessage> = {}): Chat {
  const base: ChatMessage = {
    query:
      "Create an EMA crossover strategy with ATR-based stop loss and 2:1 RR",
    timestamp: new Date(Date.now() - 45_000).toISOString(),
    ...overrides,
  };
  return {
    id: "__preview__",
    title: "Preview Thread",
    dateGroup: "Today",
    threadId: "__preview_thread__",
    createdAt: new Date(Date.now() - 300_000).toISOString(),
    lastMessageAt: new Date().toISOString(),
    messages: [base],
  };
}

// ─── Node fixture type ─────────────────────────────────────────────────────
export interface PipelineNodeFixture {
  /** Unique node ID used as dropdown key */
  id: string;
  /** Human-readable label shown in the node selector */
  label: string;
  /** Short description of what this stage does */
  description: string;
  /** Injected into page-level `generationStatus` */
  generationStatus: GenerationStatus;
  /** `true` while the mock "generation" is in-flight */
  assistantLoading: boolean;
  /** The mock Chat to render inside ChatMessages */
  activeChat: Chat;
}

// ─── All pipeline node fixtures ────────────────────────────────────────────
export const PIPELINE_NODE_FIXTURES: PipelineNodeFixture[] = [
  // ── Node 0: Clarification Poll (QA) ──────────────────────────────────────
  {
    id: "node_clarification_poll",
    label: "0 · Clarification Poll (QA)",
    description: "Mocking the type 30 Clarification Poll event (waiting for user input)",
    generationStatus: {
      stage: "idle",
      phase: null,
      message: "",
      progress: 0,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: false,
    activeChat: mockChat({
      query: "//@version=5\nindicator(\"My Script\")\nplot(close)",
      isPoll: true,
      pollQuestion: "What would you like to do with this code?",
      pollOptions: [
        "Refactor / modernise this code to Pine Script v6",
        "Explain what this code does",
        "Fix compilation errors in this code"
      ],
      pollDisabled: false,
    }),
  },

  // ── Node 1: Intent / Preparing ──────────────────────────────────────────
  {
    id: "node_preparing",
    label: "1 · Intent / Preparing",
    description: "Backend acknowledged the request and is routing intent",
    generationStatus: {
      stage: "preparing",
      phase: null,
      message: "Preparing Your Request",
      progress: 5,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
    }),
  },

  // ── Node 2: Keyword Search ───────────────────────────────────────────────
  {
    id: "node_extracting_keywords",
    label: "2 · Keyword Search",
    description:
      "Searching the knowledge base for relevant trading logic patterns",
    generationStatus: {
      stage: "extracting_keywords",
      phase: null,
      message: "Searching for Trading Logics",
      progress: 12,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
    }),
  },

  // ── Node 3: Requirement Extraction ──────────────────────────────────────
  {
    id: "node_extracting_requirements",
    label: "3 · Requirement Extraction",
    description: "Parsing the prompt into structured code requirements",
    generationStatus: {
      stage: "extracting_requirements",
      phase: null,
      message: "Extracting Requirements",
      progress: 22,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      requirements: SAMPLE_REQUIREMENTS,
    }),
  },

  // ── Node 4: Checklist Generation ────────────────────────────────────────
  {
    id: "node_generating_checklist",
    label: "4 · Checklist Generation",
    description:
      "Building the validation checklist from extracted requirements",
    generationStatus: {
      stage: "generating_checklist",
      phase: null,
      message: "Generating Checklist",
      progress: 30,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      requirements: SAMPLE_REQUIREMENTS,
    }),
  },

  // ── Node 5: Code Generation (streaming) ─────────────────────────────────
  {
    id: "node_generating",
    label: "5 · Code Generation",
    description: "Streaming Pine Script code chunks to the editor",
    generationStatus: {
      stage: "generating",
      phase: "generation",
      message: "Generating Your Script",
      progress: 55,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT.slice(0, 600) + "\n// ...",
      isStreaming: true,
      type: "Generate",
    }),
  },

  // ── Node 6: Checklist Validation (overlay) ──────────────────────────────
  {
    id: "node_validating_requirements",
    label: "6 · Checklist Validation",
    description: "Validating the generated code against all requirements",
    generationStatus: {
      stage: "validating_requirements",
      phase: null,
      message: "Validating Requirements",
      progress: 65,
      isCompiling: true,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
      requirements: SAMPLE_REQUIREMENTS,
    }),
  },

  // ── Node 7: Overall Score Check ──────────────────────────────────────────
  {
    id: "node_analyzing_output",
    label: "7 · Overall Score Check",
    description: "Evaluating final quality score against threshold",
    generationStatus: {
      stage: "analyzing_output",
      phase: null,
      message: "Analyzing Results",
      progress: 72,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
    }),
  },

  // ── Node 8: Repair Loop ──────────────────────────────────────────────────
  {
    id: "node_repairing_requirements",
    label: "8 · Repair Loop",
    description:
      "Repairing code to satisfy failed checklist items (attempt 1/3)",
    generationStatus: {
      stage: "repairing_requirements",
      phase: null,
      message: "Repairing Requirements",
      progress: 78,
      isCompiling: true,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
      validatedChecklists: SAMPLE_VALIDATED_CHECKLISTS,
    }),
  },

  // ── Node 9: Compile ──────────────────────────────────────────────────────
  {
    id: "node_compiling",
    label: "9 · Compile",
    description: "Sending script to TradingView compiler for validation",
    generationStatus: {
      stage: "compiling",
      phase: "start",
      message: "Compiling Your Script",
      progress: 85,
      isCompiling: true,
      isRegenerating: false,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
    }),
  },

  // ── Node 10: Bugfix Loop ─────────────────────────────────────────────────
  {
    id: "node_fixing_build_errors",
    label: "10 · Bugfix Loop",
    description: "Fixing compiler errors - attempt 1/3",
    generationStatus: {
      stage: "fixing_build_errors",
      phase: null,
      message: "Fixing Build Errors",
      progress: 88,
      isCompiling: false,
      isRegenerating: true,
    },
    assistantLoading: true,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
    }),
  },

  // ── Node 11: Compile Success (End) ───────────────────────────────────────
  {
    id: "node_compile_success",
    label: "11 · Compile Success",
    description: "Script compiled and ready - pipeline complete",
    generationStatus: {
      stage: "idle",
      phase: "success",
      message: "",
      progress: 100,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: false,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
      compiled: true,
      eligible: true,
      overview: {
        total_pnl: "+$4,812.50 (+48.13%)",
        max_drawdown_value: "$1,230.00",
        max_drawdown_pct: "12.30%",
        total_trades: "142",
        win_rate: "58.45%",
        profit_factor: "1.87",
      },
    }),
  },

  // ── Node 12: Compile Failure (Error card) ────────────────────────────────
  {
    id: "node_compile_failure",
    label: "12 · Compile Failure",
    description: "All compile/repair attempts exhausted - error card shown",
    generationStatus: {
      stage: "idle",
      phase: null,
      message: "",
      progress: 0,
      isCompiling: false,
      isRegenerating: false,
    },
    assistantLoading: false,
    activeChat: mockChat({
      query: "Create an EMA crossover strategy with ATR-based stop loss",
      code: SAMPLE_PINE_SCRIPT,
      isStreaming: false,
      type: "Generate",
      compiled: false,
      compileError: true,
    }),
  },
];

/** Convenience map for O(1) lookup by node ID */
export const PIPELINE_NODE_FIXTURE_MAP: Record<string, PipelineNodeFixture> =
  Object.fromEntries(PIPELINE_NODE_FIXTURES.map((f) => [f.id, f]));
