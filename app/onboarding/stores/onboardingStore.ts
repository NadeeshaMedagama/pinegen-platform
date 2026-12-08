"use client";

import { create } from "zustand";
import {
  ONBOARDING_QUESTION_COUNT,
  getOnboardingStep,
} from "@/lib/onboarding/steps";
import type { OnboardingFormState } from "@/lib/onboarding/types";

export { ONBOARDING_QUESTION_COUNT };

interface OnboardingState extends OnboardingFormState {
  /** Current step index: 0–5 = questionnaire. */
  step: number;
  isSubmitting: boolean;

  setTradingExperience: (value: string) => void;
  setPineScriptExperience: (value: string) => void;
  toggleGoal: (goal: string) => void;
  setCustomGoal: (value: string) => void;
  toggleMarket: (market: string) => void;
  setMarkets: (markets: string[]) => void;
  setCustomMarket: (value: string) => void;
  setTradingStyle: (value: string) => void;
  setCustomTradingStyle: (value: string) => void;
  toggleReferralSource: (source: string) => void;

  nextStep: () => void;
  prevStep: () => void;
  skipStep: () => void;
  goToStep: (step: number) => void;
  setIsSubmitting: (value: boolean) => void;
  getFormState: () => OnboardingFormState;
  reset: () => void;
  markStepCompleted: (stepId: string) => void;
  markStepSkipped: (stepId: string) => void;
}

const initialFormState: OnboardingFormState & {
  step: number;
  isSubmitting: boolean;
} = {
  step: 0,
  tradingExperience: null,
  pineScriptExperience: null,
  goals: [],
  customGoal: "",
  markets: [],
  customMarket: "",
  tradingStyle: null,
  customTradingStyle: "",
  referralSources: [],
  completedSteps: [],
  skippedSteps: [],
  isSubmitting: false,
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  ...initialFormState,

  setTradingExperience: (value) => set({ tradingExperience: value }),
  setPineScriptExperience: (value) => set({ pineScriptExperience: value }),

  toggleGoal: (goal) =>
    set((state) => ({
      goals: state.goals.includes(goal)
        ? state.goals.filter((g) => g !== goal)
        : [...state.goals, goal],
    })),
  setCustomGoal: (value) => set({ customGoal: value }),

  toggleMarket: (market) =>
    set((state) => ({
      markets: state.markets.includes(market)
        ? state.markets.filter((m) => m !== market)
        : [...state.markets, market],
    })),
  setMarkets: (markets) => set({ markets }),
  setCustomMarket: (value) => set({ customMarket: value }),

  setTradingStyle: (value) => set({ tradingStyle: value }),
  setCustomTradingStyle: (value) => set({ customTradingStyle: value }),

  toggleReferralSource: (source) =>
    set((state) => ({
      referralSources: state.referralSources.includes(source)
        ? state.referralSources.filter((s) => s !== source)
        : [...state.referralSources, source],
    })),

  nextStep: () =>
    set((state) => ({
      step: Math.min(state.step + 1, ONBOARDING_QUESTION_COUNT - 1),
    })),

  prevStep: () =>
    set((state) => ({
      step: Math.max(state.step - 1, 0),
    })),

  skipStep: () =>
    set((state) => {
      const stepDef = getOnboardingStep(state.step);
      const next: Partial<OnboardingState> = {
        step: Math.min(state.step + 1, ONBOARDING_QUESTION_COUNT - 1),
      };

      // Skipping means "no answer" - drop partial selections (e.g. Other without text).
      if (stepDef?.id === "markets") {
        next.markets = [];
        next.customMarket = "";
      } else if (stepDef?.id === "tradingStyle") {
        next.tradingStyle = null;
        next.customTradingStyle = "";
      }

      return next;
    }),

  goToStep: (step) =>
    set({
      step: Math.max(0, Math.min(step, ONBOARDING_QUESTION_COUNT - 1)),
    }),

  setIsSubmitting: (value) => set({ isSubmitting: value }),

  getFormState: () => {
    const {
      tradingExperience,
      pineScriptExperience,
      goals,
      customGoal,
      markets,
      customMarket,
      tradingStyle,
      customTradingStyle,
      referralSources,
      completedSteps,
      skippedSteps,
    } = get();
    return {
      tradingExperience,
      pineScriptExperience,
      goals,
      customGoal,
      markets,
      customMarket,
      tradingStyle,
      customTradingStyle,
      referralSources,
      completedSteps,
      skippedSteps,
    };
  },

  reset: () => set({ ...initialFormState }),
  
  markStepCompleted: (stepId) =>
    set((state) => ({
      completedSteps: state.completedSteps.includes(stepId)
        ? state.completedSteps
        : [...state.completedSteps, stepId],
      skippedSteps: state.skippedSteps.filter((id) => id !== stepId),
    })),

  markStepSkipped: (stepId) =>
    set((state) => ({
      skippedSteps: state.skippedSteps.includes(stepId)
        ? state.skippedSteps
        : [...state.skippedSteps, stepId],
      completedSteps: state.completedSteps.filter((id) => id !== stepId),
    })),
}));
