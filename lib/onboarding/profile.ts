import type { OnboardingCompletePayload } from "./completePayload";
import type { OnboardingProfileDocument } from "./types";

/**
 * Normalize questionnaire answers for `customer.onboardingProfile`.
 * Custom text is folded into list fields; skipped optional steps stay empty.
 */
export function profileDocFromPayload(
  payload: OnboardingCompletePayload,
): OnboardingProfileDocument {
  const goals = [...payload.goals];
  const customGoalText = payload.customGoal.trim();
  if (customGoalText.length > 0 && !goals.includes(customGoalText)) {
    goals.push(customGoalText);
  }

  const customMarketText = payload.markets.includes("Other")
    ? payload.customMarket.trim()
    : "";
  const markets = payload.markets
    .filter((m) => m !== "Other")
    .concat(customMarketText.length > 0 ? [customMarketText] : []);

  const styleTrimmed = payload.tradingStyle.trim();
  const tradingStyle =
    styleTrimmed === "Other"
      ? payload.customTradingStyle.trim()
      : styleTrimmed;

  return {
    tradingExperience: payload.tradingExperience.trim(),
    pineScriptExperience: payload.pineScriptExperience.trim(),
    goals,
    markets,
    tradingStyle,
    referralSources: [...payload.referralSources],
  };
}
