import { z } from "zod";
import type { OnboardingFormState } from "./types";

const stringArray = (maxItems: number, maxLen: number) =>
  z.array(z.string().max(maxLen)).max(maxItems);

/**
 * Body for POST /api/onboarding/complete.
 * Rules mirror `ONBOARDING_STEPS`: required steps must be filled;
 * skippable steps (markets, trading style) may be empty when the user skipped.
 */
export const onboardingCompletePayloadSchema = z
  .object({
    tradingExperience: z.string().max(80),
    pineScriptExperience: z.string().max(120),
    goals: stringArray(24, 200),
    customGoal: z.string().max(500),
    markets: stringArray(24, 80),
    customMarket: z.string().max(500),
    tradingStyle: z.string().max(80),
    customTradingStyle: z.string().max(500),
    referralSources: stringArray(24, 120),
    completedSteps: z.array(z.string()),
    skippedSteps: z.array(z.string()),
  })
  .superRefine((data, ctx) => {
    // If the user selected "Other", they must provide custom text
    if (data.markets.includes("Other") && data.customMarket.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        message: 'Please specify the market when "Other" is selected',
        path: ["customMarket"],
      });
    }
    if (data.tradingStyle === "Other" && data.customTradingStyle.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        message: 'Please specify your trading style when "Other" is selected',
        path: ["customTradingStyle"],
      });
    }
  });

export type OnboardingCompletePayload = z.infer<
  typeof onboardingCompletePayloadSchema
>;

/** Pick form fields from store/API for validation helpers. */
export function formStateFromPayload(
  payload: OnboardingCompletePayload,
): OnboardingFormState {
  return {
    tradingExperience: payload.tradingExperience || null,
    pineScriptExperience: payload.pineScriptExperience || null,
    goals: payload.goals,
    customGoal: payload.customGoal,
    markets: payload.markets,
    customMarket: payload.customMarket,
    tradingStyle: payload.tradingStyle || null,
    customTradingStyle: payload.customTradingStyle,
    referralSources: payload.referralSources,
    completedSteps: payload.completedSteps,
    skippedSteps: payload.skippedSteps,
  };
}
