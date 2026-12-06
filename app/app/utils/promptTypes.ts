"use client";

export type PromptCategory = "Generate" | "Explain" | "Other";

export type PromptType = "code" | "fix" | "explain" | "ask" | "chat";

export const DEFAULT_PROMPT_TYPE: PromptType = "code";

export const PROMPT_TYPE_TO_CATEGORY: Record<PromptType, PromptCategory> = {
  code: "Generate",
  fix: "Generate",
  explain: "Explain",
  ask: "Other",
  chat: "Other",
};

export const CATEGORY_TO_DEFAULT_PROMPT_TYPE: Record<
  PromptCategory,
  PromptType
> = {
  Generate: "code",
  Explain: "explain",
  Other: "chat",
};

export const PROMPT_CATEGORY_LABELS: Record<PromptCategory, string> = {
  Generate: "Generate",
  Explain: "Explain",
  Other: "Other",
};

export const normalizeResponseCategory = (
  value?: string | null
): PromptCategory | null => {
  if (!value) return null;
  const normalized = value.toLowerCase();
  if (normalized.includes("generate") || normalized.includes("code")) {
    return "Generate";
  }
  if (normalized.includes("explain")) {
    return "Explain";
  }
  if (normalized.includes("fix")) {
    return "Generate";
  }
  if (normalized.includes("ask") || normalized.includes("chat")) {
    return "Other";
  }
  return "Other";
};

export const isExplanationRequest = (
  query?: string | null,
  type?: string | null,
  intent?: string | null,
  phase?: string | null,
): boolean => {
  if (type && type.trim().toLowerCase() === "explain") return true;
  if (intent && intent.trim().toUpperCase() === "EXPLAIN") return true;
  if (phase && phase.trim().toLowerCase() === "explaining") return true;
  if (!query) return false;
  const q = query.trim().toLowerCase();
  if (/^(please\s+)?(can\s+you\s+)?explain\b/i.test(q)) return true;
  if (/^explain\b/i.test(q)) return true;
  if (/\bexplain\s+(this|the|my|how|why|what|code|strategy|rules?)\b/i.test(q)) return true;
  return false;
};
