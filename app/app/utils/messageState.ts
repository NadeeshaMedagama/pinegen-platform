import { ChatMessage } from "../types/chat";

const COMPILATION_FAILURE_TYPES = new Set(["generate", "refactor"]);

function normalizeType(type?: string): string {
  return String(type || "")
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "");
}

/**
 * Check if a message represents a user-stopped generation.
 * Handles both boolean and stringified boolean values from the database.
 */
export function isMessageStopped(message: ChatMessage): boolean {
  if (!message) return false;
  const stopped = (message as any).stopped;
  return stopped === true || String(stopped ?? "").toLowerCase() === "true";
}

export function isCompilationError(message: ChatMessage): boolean {
  if (!message) return false;

  if (message.compileError) return true;

  const normalizedType = normalizeType(message.type);
  if (normalizedType === "compileerror") return true;

  // Hydrated backend failures: Generate/Refactor request that never compiled.
  if (
    COMPILATION_FAILURE_TYPES.has(normalizedType) &&
    message.compiled === false
  ) {
    return true;
  }

  return false;
}

/**
 * Check if a message has valid backtest results available for display.
 * Indicators, compilation failures, and messages without overview data return false.
 */
export function hasBacktestOverview(message: ChatMessage | null): boolean {
  if (!message) return false;
  if (isCompilationError(message)) return false;

  const code = message.code || "";
  // Indicators and studies do not execute strategy backtests
  if (/\bindicator\s*\(/.test(code) || /\bstudy\s*\(/.test(code)) {
    return false;
  }

  // Must have an overview or backtest payload
  if (message.overview && typeof message.overview === "object") {
    return true;
  }

  if ((message as any).backtest && typeof (message as any).backtest === "object") {
    return true;
  }

  return false;
}
