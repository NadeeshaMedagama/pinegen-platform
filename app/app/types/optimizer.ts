/**
 * Types and interfaces for the PineGen Backtest Optimizer Proxy & Workspace
 * Strictly following the Frontend Integration & API Documentation and UI reference screens.
 */

export interface BacktestOptimizeRequest {
  thread_id: string;
  message_id: string;
}

export interface StreamEvent<T = any> {
  id: number;
  name:
    | "ping"
    | "started"
    | "progress"
    | "parameters_extracted"
    | "candidates_generated"
    | "candidate_backtest_started"
    | "candidate_completed"
    | "candidate_backtest_finished"
    | "winner_selected"
    | "total_cost"
    | "completed"
    | "error";
  payload: T;
}

export interface OptimizerHealthChecks {
  database?: { status: string };
  browser?: { status: string };
  page_pool?: {
    status: string;
    available?: number;
    busy?: number;
    total?: number;
  };
}

export interface OptimizerHealthResponse {
  status: "ok" | "degraded" | "error";
  service: string;
  timestamp: string;
  checks?: OptimizerHealthChecks;
  detail?: string;
}

export interface ExtractedParameter {
  name: string;
  type: "integer" | "float" | "string" | "boolean";
  default: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  selected?: boolean;
  valuesCount?: number;
}

export interface CandidateVariant {
  id: number;
  style: string;
  parameters: Record<string, number | string | boolean>;
  code?: string;
  kpis?: CandidateKPIs;
}

export interface CandidateKPIs {
  total_pnl_usd: number;
  total_pnl_percentage: number;
  max_equity_drawdown: number;
  max_equity_drawdown_percentage: number;
  total_trades: number;
  profitable_trades_percentage: number;
  profitable_trades_fraction?: string;
  profit_factor: number;
  image?: string;
  errors?: string[];
}

export interface OptimizationRun {
  id: string;
  threadId: string;
  messageId: string;
  iterationIndex: number; // 0, 1, 2 => #1, #2, #3
  email?: string;
  symbol: string;
  timeframe: string;
  status: "completed" | "running" | "blocked" | "fragile" | "robust" | "overfit" | "unverified" | "error";
  submissionId?: string;
  runId?: string;
  totalCostUsd?: number;
  creditsDeducted?: number;
  winningVariantId?: number | null;
  selectorReasoning?: string | null;
  selectorWarning?: string | null;
  variants: CandidateVariant[];
  createdAt: string;
  updatedAt?: string;
  // Extended fields for Walk-Forward & Selected Run presentation
  verdictType?: "robust" | "fragile" | "overfit" | "unverified";
  tuningPf?: number;
  unseenPf?: number;
  retentionPercentage?: number;
  profitableWindowsCount?: number;
  totalWindowsCount?: number;
  testedSettingsCount?: number;
  parametersSummary?: string; // e.g. "Fast, Slow · on v1"
  metricFocus?: string; // e.g. "Steadiest", "Most profit", "Smallest dips", "Most wins"
  bestProfitPct?: number; // e.g. 61.8
  beforeProfitPct?: number; // e.g. 38.1
  combinationsCount?: number; // e.g. 120
  costsIncluded?: boolean;
  isApplied?: boolean;
  appliedVersion?: string; // e.g. "v2"
  windows?: WalkForwardWindow[];
}

export interface WalkForwardWindow {
  index: number;
  label: string; // e.g. "Window 1 · Mar-Apr"
  tunePf: number;
  testPf: number;
  testProfitUsd: number;
  passed: boolean;
  status?: "done" | "tuning" | "queued";
}

export interface TestedSettingRow {
  id: string | number;
  parameters: Record<string, number | string>;
  atr?: number;
  adx?: number;
  lookback?: number;
  score: number;
  profitFactor: number;
  drawdownPercentage: number;
  trades: number;
  stability: "stable_area" | "lucky_spike" | "too_few_trades";
}

export interface SelectedRunRow {
  id: string | number;
  variantId?: number | string;
  parameters?: Record<string, number | string | boolean>;
  code?: string;
  settingsLabel: string; // e.g. "F12 · S34"
  formattedParams?: string;
  profitPct: number;
  winRatePct: number;
  dipPct: number;
  status: "holds_up" | "likely_overfit" | "unverified";
  isApplied?: boolean;
  isWinner?: boolean;
  kpis?: CandidateKPIs;
}

export type OptimizerStep =
  | "first_visit"
  | "check"
  | "setup"
  | "run"
  | "verdict"
  | "selected_run"
  | "all_settings"
  | "error";

export interface StrategyPrecheckItem {
  id: "declaration" | "lookahead" | "repaint" | "costs" | "trades";
  title: string;
  description: string;
  status: "pass" | "blocker" | "warning";
  lineNumber?: number;
  snippet?: string;
  explanation?: string;
}
