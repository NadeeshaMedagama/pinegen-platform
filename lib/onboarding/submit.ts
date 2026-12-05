import type { OnboardingCompletePayload } from "./completePayload";
import type { OnboardingFormState } from "./types";

/** Map store state to the JSON body for POST /api/onboarding/complete. */
export function toCompletePayload(state: OnboardingFormState): OnboardingCompletePayload {
  return {
    tradingExperience: state.tradingExperience?.trim() ?? "",
    pineScriptExperience: state.pineScriptExperience?.trim() ?? "",
    goals: [...state.goals],
    customGoal: state.customGoal.trim(),
    markets: [...state.markets],
    customMarket: state.customMarket.trim(),
    tradingStyle: state.tradingStyle?.trim() ?? "",
    customTradingStyle: state.customTradingStyle.trim(),
    referralSources: [...state.referralSources],
    completedSteps: [...state.completedSteps],
    skippedSteps: [...state.skippedSteps],
  };
}
