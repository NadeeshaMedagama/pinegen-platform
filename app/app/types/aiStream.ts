/**
 * AI stream event contract - mirrors backend `dto/aiStream/response_dto.py`.
 * Envelope: { type: number, thread_id?: string, data: T | null }
 */

export const AI_STREAM_EVENT_TYPE = {
  STREAM_START: 0,
  STATUS: 1,
  ERROR: 2,
  CODE_CHUNK: 3,
  TEXT_CHUNK: 4,
  INTENT: 5,
  FINISHED_RESULT: 6,
  STREAM_END: 7,
  START_CODE_STREAMING: 8,
  END_CODE_STREAMING: 9,
  START_TEXT_STREAMING: 10,
  END_TEXT_STREAMING: 11,
  /** Unified start: generation / refactor / consult / smalltalk / explain */
  START_AI_RESPONSE: 12,
  START_CODE_REFACTORING: 13,
  START_EXPLANATION: 14,
  END_EXPLANATION: 15,
  START_CONSULTANT: 16,
  END_CONSULTANT: 17,
  START_CODE_COMPILATION: 18,
  CODE_COMPILATION_SUCCESS: 19,
  CODE_COMPILATION_FAILED: 20,
  START_CODE_REFINING: 21,
  MAX_COMPILATION_ATTEMPTS_FAILED: 22,
  /** Unified end: generation / refactor / consult / smalltalk / explain */
  END_AI_RESPONSE: 23,
  END_CODE_REFACTORING: 24,
  /** Reserved / legacy phase-end marker; no-op in current UI. */
  PHASE_END_RESERVED: 25,
  END_CODE_REFINING: 26,
  REQUIREMENTS_LIST: 28,
  VALIDATED_CHECKLIST: 29,
  CLARIFICATION_POLL: 30,
  PING: 100,
  REQUEST_COST: 101,
} as const;

export type AiStreamEventType =
  (typeof AI_STREAM_EVENT_TYPE)[keyof typeof AI_STREAM_EVENT_TYPE];

export interface AiStreamEventEnvelope<T = unknown> {
  /** Narrowed to the known event type union; accepts any number for forward-compat. */
  type: AiStreamEventType | number;
  thread_id?: string;
  data?: T | null;
}

export interface StreamRequirementData {
  requirement: string;
  description?: string;
  priority: "high" | "medium" | "low";
}

export interface StreamRequirementsListData {
  requirements: StreamRequirementData[];
}

export interface StreamChecklistItem {
  item: string;
  checked: boolean;
  score: number;
}

export interface StreamValidatedRequirement {
  requirement: string;
  description: string;
  priority: "high" | "medium" | "low";
  checklist: StreamChecklistItem[];
}

export interface StreamValidatedChecklistData {
  checklists: StreamValidatedRequirement[];
}

export interface StreamClarificationPollData {
  question: string;
  options: string[];
}

export interface StreamStatusData {
  status: string;
  progress: number;
}

export interface StreamErrorData {
  message: string;
}

export interface StreamCodeChunkData {
  chunk: string;
}

export interface StreamTextChunkData {
  chunk: string;
}

export interface StreamIntentData {
  intent: string;
}

export interface StreamBacktestData {
  total_pnl_usd?: number;
  total_pnl_percentage?: number;
  max_equity_drawdown?: number;
  max_equity_drawdown_percentage?: number;
  total_trades?: number;
  profitable_trades_percentage?: number;
  profitable_trades_fraction?: string;
  profit_factor?: number;
}

export interface StreamFinishedResultData {
  success: boolean;
  image_url?: string | null;
  generated_code?: string | null;
  maximum_validations_occurred?: boolean;
  current_attempt_count?: number;
  intent?: string | null;
  text?: string | null;
  backtest?: StreamBacktestData | null;
  /** Compilation error list emitted when success=false. */
  errors?: unknown[] | null;
  /** Alias used by some backend versions. */
  compilation_errors?: unknown[] | null;
}

export interface StreamRequestCostData {
  /** May arrive as a string from some backend versions; always coerce before use. */
  cost: number | string;
}

/** All numeric types the client handles (matches backend StreamEvent union). */
export const HANDLED_AI_STREAM_EVENT_TYPES: readonly number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
  22, 23, 24, 25, 26, 28, 29, 30, 100, 101,
];

/**
 * @deprecated No callers exist in the codebase. Use direct numeric comparison
 * against `AI_STREAM_EVENT_TYPE` constants instead.
 */
export function normalizeAiStreamEventType(
  raw: unknown,
): number | string | null {
  if (typeof raw === "number" && !Number.isNaN(raw)) return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
    return trimmed;
  }
  return null;
}

export function parseStreamThreadId(
  envelope: AiStreamEventEnvelope,
  data?: Record<string, unknown>,
): string | null {
  const fromEnvelope = envelope.thread_id;
  if (fromEnvelope && String(fromEnvelope).trim()) {
    return String(fromEnvelope).trim();
  }
  const fromData = data?.thread_id ?? data?.threadId;
  if (fromData && String(fromData).trim()) {
    return String(fromData).trim();
  }
  return null;
}

export type StreamCodePhase = "generation" | "refactoring" | "refining" | null;

export function intentToCodePhase(intent: string | null): StreamCodePhase {
  const i = (intent || "").toUpperCase();
  if (i === "REFACTOR" || i === "REFACTORING") return "refactoring";
  return "generation";
}

export function streamPhaseStatusMessage(phase: StreamCodePhase): string {
  switch (phase) {
    case "refining":
      return "Refining Your Script";
    case "refactoring":
      return "Refactoring Your Script";
    case "generation":
      return "Generating Your Script";
    default:
      return "Processing...";
  }
}

export function resolveAiStartUi(intent: string | null): {
  phase: string;
  message: string;
} {
  const i = (intent || "").toUpperCase();
  if (i === "REFACTOR" || i === "REFACTORING") {
    return { phase: "refactoring", message: "Refactoring Your Script..." };
  }
  if (i === "EXPLAIN") {
    return { phase: "explaining", message: "Preparing Explanation..." };
  }
  if (i === "CONSULT" || i === "SMALL_TALK") {
    return { phase: "consulting", message: "Consulting..." };
  }
  return { phase: "ai-response", message: "Generating Your Script" };
}
