/**
 * Raw questionnaire state while the user moves through steps.
 * Nullable singles mean "not answered yet"; empty arrays mean "none selected".
 */
export interface OnboardingFormState {
  tradingExperience: string | null;
  pineScriptExperience: string | null;
  goals: string[];
  customGoal: string;
  markets: string[];
  customMarket: string;
  tradingStyle: string | null;
  customTradingStyle: string;
  referralSources: string[];
  completedSteps: string[];
  skippedSteps: string[];
}

/** Persisted on `customer.onboardingProfile` after normalization. */
export interface OnboardingProfileDocument {
  tradingExperience: string;
  pineScriptExperience: string;
  goals: string[];
  markets: string[];
  tradingStyle: string;
  referralSources: string[];
}

/**
 * Document stored in the `customer_onboarding` collection.
 * One document per user, keyed by customerId.
 */
export interface CustomerOnboardingDocument {
  /** ObjectId ref to customers._id */
  customerId: unknown;
  /** Denormalized email for admin/analytics queries */
  email: string;

  // Questionnaire answers (empty strings/arrays when skipped)
  tradingExperience: string;
  pineScriptExperience: string;
  goals: string[];
  markets: string[];
  tradingStyle: string;
  referralSources: string[];

  /** true when the user clicked "Skip for now" instead of completing all steps */
  skipped: boolean;
  /** ISO timestamp when skipped; null if completed */
  skippedAt: string | null;
  /** 0-based index of the last step the user reached before skipping/completing */
  lastStepReached: number;
  /** ISO timestamp when all steps were finished; null if skipped */
  completedAt: string | null;

  /** IDs of the steps the user explicitly completed */
  completedSteps: string[];
  /** IDs of the steps the user explicitly skipped */
  skippedSteps: string[];

  createdAt: string;
  updatedAt: string;
}
