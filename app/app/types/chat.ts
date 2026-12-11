"use client";

import { PromptCategory, PromptType } from "../utils/promptTypes";
import { StreamRequirementData, StreamValidatedRequirement } from "./aiStream";

/**
 * Formatted backtest overview data produced from the stream's
 * `StreamBacktestData` payload (event type 6).
 */
export interface BacktestOverview {
  total_pnl: string;
  max_drawdown_value: string;
  max_drawdown_pct: string;
  total_trades: string;
  win_rate: string;
  profit_factor: string;
  profitable_trades_fraction?: string;
}

/**
 * A single entry in the generation status log displayed during streaming.
 */
export interface GenerationStatusLogEntry {
  time: string;
  type: string;
  stage?: string;
  phase?: string | null;
  message?: string;
}

export interface PromptRequestContext {
  referenceId: string;
  threadId?: string | null;
  prompt: string;
  userPromptType: PromptType;
  userCategory: PromptCategory;
  messageIndex?: number | null;
}


export interface GenerationStatus {
  stage: "idle" | "preparing" | "extracting_keywords" | "extracting_requirements" | "generating_checklist" | "validating_requirements" | "repairing_requirements" | "searching_for_trading_logics" | "generating" | "sending_script" | "analyzing_output" | "compiling" | "regenerating" | "fixing_build_errors" | "retrying" | "error" | "processing";
  phase: string | null;
  message: string;
  progress?: number; // 0-100
  intent?: string; // User intent from backend
  isCompiling: boolean;
  isRegenerating: boolean;
  /** Client-side timestamp (Date.now()) captured when this stage first began. Used for accurate per-stage progress. */
  stageStartedAt?: number;
  /** Request cost (credits) from stream event type 101 */
  requestCost?: number;
}

export interface ChatMessage {
  message_id?: string;
  query?: string;
  images?: string[];
  code?: string;
  image_url?: string;
  explanation?: string;
  type?: string;
  compiled?: boolean;
  timestamp: string;
  isSystemMessage?: boolean;
  systemMessage?: string;
  isPoll?: boolean;
  pollQuestion?: string;
  pollOptions?: string[];
  pollDisabled?: boolean;
  compileError?: boolean | string; // Can be boolean or string for compatibility
  isStreaming?: boolean;
  /** Active code stream phase from backend (generation / refactoring / refining). */
  codeStreamPhase?: "generation" | "refactoring" | "refining" | null;
  overview?: BacktestOverview | null;
  eligible?: boolean;
  /** When true, generation was stopped; show "Generation Stopped - Start a New Request to Continue" */
  stopped?: boolean;
  /** Request cost (credits) for this generation, from stream event type 101 */
  requestCost?: number;
  isCompiling?: boolean;
  validationSuccess?: boolean;
  validationFailed?: boolean;
  requirements?: StreamRequirementData[];
  validatedChecklists?: StreamValidatedRequirement[];
  /**
   * Written by `useStreaming` when a compilation error message is stored
   * alongside the message for display in the compile-error card.
   */
  content?: string;
}

export interface Chat {
  id: string;
  title: string;
  dateGroup: string;
  messages: ChatMessage[];
  threadId: string | null;
  createdAt: string;
  lastMessageAt?: string;
}
