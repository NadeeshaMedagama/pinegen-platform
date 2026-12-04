import type { OnboardingFormState } from "./types";
import { getOnboardingStep } from "./steps";

/**
 * Whether the user may press Continue on this step (not Skip).
 * Skippable steps use `skipStep` and may leave fields empty.
 */
export function canProceedFromStep(
  stepIndex: number,
  state: OnboardingFormState,
): boolean {
  const step = getOnboardingStep(stepIndex);
  if (!step) return false;

  switch (step.id) {
    case "tradingExperience":
      return Boolean(state.tradingExperience?.trim());
    case "pineScriptExperience":
      return Boolean(state.pineScriptExperience?.trim());
    case "goals":
      return state.goals.length > 0 || state.customGoal.trim().length > 0;
    case "markets":
      if (state.markets.length === 0) return false;
      if (state.markets.includes("Other")) {
        return state.customMarket.trim().length > 0;
      }
      return true;
    case "tradingStyle":
      if (!state.tradingStyle) return false;
      if (state.tradingStyle === "Other") {
        return state.customTradingStyle.trim().length > 0;
      }
      return true;
    case "referralSources":
      return state.referralSources.length > 0;
    default:
      return false;
  }
}
