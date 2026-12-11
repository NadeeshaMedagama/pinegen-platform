"use client";

import {
  PROMPT_CHAR_LIMIT_DEFAULT,
  getPromptCharLimit,
} from "@/lib/promptCharLimit";

/** @deprecated Use getPromptCharLimit(packageType) for tier-aware limits. */
export const CHAR_LIMIT = PROMPT_CHAR_LIMIT_DEFAULT;

export { getPromptCharLimit };

// Prompt suggestions for trading ideas
export const PROMPT_SUGGESTIONS = [
  "Create a moving average crossover strategy",
  "Build a RSI divergence indicator",
  "Design a Bollinger Bands breakout system",
  "Develop a MACD histogram strategy",
  "Develop a trend following strategy",
];

// Multi-row input height configuration
export const INPUT_LINE_HEIGHT = 24;
export const MIN_MULTI_ROW_LINES = 3;
export const MAX_MULTI_ROW_LINES = 8;
export const MIN_TEXTAREA_HEIGHT = MIN_MULTI_ROW_LINES * INPUT_LINE_HEIGHT; // 72px
export const MAX_TEXTAREA_HEIGHT = MAX_MULTI_ROW_LINES * INPUT_LINE_HEIGHT; // 192px
