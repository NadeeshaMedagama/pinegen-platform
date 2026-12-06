import { PromptType } from "../components/PromptTypeSelector";

/**
 * Backend type constants
 */
export type BackendPromptType =
  | "GENERATE"
  | "REFACTOR"
  | "EXPLAIN"
  | "CONSULT"
  | "SMALL_TALK";

/**
 * Database type constants
 */
export type DatabasePromptType = "Generate" | "Explain" | "Other";

/**
 * Maps frontend prompt type to backend type
 */
export const FRONTEND_TO_BACKEND_TYPE: Record<PromptType, BackendPromptType> = {
  code: "GENERATE",
  fix: "REFACTOR",
  explain: "EXPLAIN",
  ask: "CONSULT",
  chat: "SMALL_TALK",
};

/**
 * Maps backend type to frontend type
 */
export const BACKEND_TO_FRONTEND_TYPE: Record<BackendPromptType, PromptType> = {
  GENERATE: "code",
  REFACTOR: "fix",
  EXPLAIN: "explain",
  CONSULT: "ask",
  SMALL_TALK: "chat",
};

/**
 * Maps frontend prompt type to database type
 */
export const FRONTEND_TO_DATABASE_TYPE: Record<PromptType, DatabasePromptType> =
  {
    code: "Generate",
    fix: "Generate",
    explain: "Explain",
    ask: "Other",
    chat: "Other",
  };

/**
 * Maps backend type to database type
 */
export const BACKEND_TO_DATABASE_TYPE: Record<
  BackendPromptType,
  DatabasePromptType
> = {
  GENERATE: "Generate",
  REFACTOR: "Generate",
  EXPLAIN: "Explain",
  CONSULT: "Other",
  SMALL_TALK: "Other",
};

/**
 * Get backend type from frontend type
 */
export function getBackendType(frontendType: PromptType): BackendPromptType {
  const backendType = FRONTEND_TO_BACKEND_TYPE[frontendType];
  return backendType;
}

/**
 * Get frontend type from backend type
 */
export function getFrontendType(backendType: BackendPromptType): PromptType {
  const frontendType = BACKEND_TO_FRONTEND_TYPE[backendType];
  // Fallback to "chat" if backend type is invalid or not found
  return frontendType || "chat";
}

/**
 * Get database type from frontend type
 */
export function getDatabaseTypeFromFrontend(
  frontendType: PromptType
): DatabasePromptType {
  return FRONTEND_TO_DATABASE_TYPE[frontendType];
}

/**
 * Get database type from backend type
 */
export function getDatabaseTypeFromBackend(
  backendType: BackendPromptType
): DatabasePromptType {
  const dbType = BACKEND_TO_DATABASE_TYPE[backendType];
  return dbType;
}

/**
 * Get display label for frontend type
 */
export function getFrontendTypeLabel(type: PromptType): string {
  const labels: Record<PromptType, string> = {
    code: "Code",
    fix: "Fix",
    explain: "Explain",
    ask: "Ask",
    chat: "Chat",
  };
  return labels[type];
}
