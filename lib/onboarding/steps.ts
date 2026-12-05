/**
 * Canonical onboarding questionnaire definition.
 * UI components read options from here; validation rules live in `validation.ts`.
 */

export const ONBOARDING_QUESTION_COUNT = 6;

export type OnboardingStepId =
  | "tradingExperience"
  | "pineScriptExperience"
  | "goals"
  | "markets"
  | "tradingStyle"
  | "referralSources";

export type OnboardingSelectionMode = "single" | "multi";

export interface OnboardingStepDefinition {
  id: OnboardingStepId;
  /** 0-based index shown in `OnboardingShell` / store `step`. */
  index: number;
  allowSkip: boolean;
  selection: OnboardingSelectionMode;
  /** Free-text field key when the step supports a custom answer. */
  customField?: "customGoal" | "customMarket" | "customTradingStyle";
  /** Single-select value that requires `customField` when chosen. */
  otherOptionValue?: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStepDefinition[] = [
  {
    id: "referralSources",
    index: 0,
    allowSkip: false,

    selection: "multi",
  },
  {
    id: "markets",
    index: 1,
    allowSkip: true,
    selection: "multi",
    customField: "customMarket",
    otherOptionValue: "Other",
  },
  {
    id: "tradingStyle",
    index: 2,
    allowSkip: true,
    selection: "single",
    customField: "customTradingStyle",
    otherOptionValue: "Other",
  },
  {
    id: "tradingExperience",
    index: 3,
    allowSkip: true,
    selection: "single",
  },
  {
    id: "pineScriptExperience",
    index: 4,
    allowSkip: true,
    selection: "single",
  },
  {
    id: "goals",
    index: 5,
    allowSkip: true,
    selection: "multi",
    customField: "customGoal",
  },
] as const;

export function getOnboardingStep(index: number): OnboardingStepDefinition | undefined {
  return ONBOARDING_STEPS[index];
}

export function stepAllowsSkip(index: number): boolean {
  return getOnboardingStep(index)?.allowSkip ?? false;
}
