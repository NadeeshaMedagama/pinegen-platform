export type EnterpriseFeatureKey =
  | "everythingInBusinessPlus"
  | "credits2500"
  | "unlimitedThreads"
  | "bestPrioritySupport"
  | "fasterAccurateAi"
  | "prioritizedPeakHours"
  | "multiVariantStrategies"
  | "freeStrategyOptimizations"
  | "teamWorkspaces"
  | "fullApiAccess"
  | "liveMarketStrategies"
  | "multiSourceStrategies";

export interface EnterpriseFeature {
  key: EnterpriseFeatureKey;
  /** Renders as a subsection heading (no checkmark). */
  section?: boolean;
  comingSoon?: boolean;
}

/** Monthly/yearly USD amounts (Stripe checkout; backend /tier-plan can override). */
export const ENTERPRISE_LIMITS = {
  creditsPerMonth: 2500,
  /** Client-side “unlimited” thread ceiling until backend defines an enterprise cap */
  threadCeiling: 1_000_000,
} as const;

/**
 * Enterprise bullets shown by default in /app upgrade modal; remaining rows use
 * "See more" (same pattern as Pro/Business cards).
 */
export const ENTERPRISE_APP_MODAL_SUMMARY_KEYS: readonly EnterpriseFeatureKey[] =
  [
    "everythingInBusinessPlus",
    "credits2500",
    "unlimitedThreads",
    "bestPrioritySupport",
  ];

export const ENTERPRISE_PRICING_CONFIG = {
  monthly: 999,
  yearly: 9590,
  features: [
    { key: "everythingInBusinessPlus", section: true },
    { key: "credits2500" },
    { key: "unlimitedThreads" },
    { key: "bestPrioritySupport" },
    { key: "fasterAccurateAi", comingSoon: true },
    { key: "prioritizedPeakHours", comingSoon: true },
    { key: "multiVariantStrategies", comingSoon: true },
    { key: "freeStrategyOptimizations", comingSoon: true },
    { key: "teamWorkspaces", comingSoon: true },
    { key: "fullApiAccess", comingSoon: true },
    { key: "liveMarketStrategies", comingSoon: true },
    { key: "multiSourceStrategies", comingSoon: true },
  ] satisfies EnterpriseFeature[],
} as const;

const _enterpriseModalSummaryKeys = new Set<string>(
  ENTERPRISE_APP_MODAL_SUMMARY_KEYS,
);

/** Rows for /app upgrade modal before “See more”. */
export const ENTERPRISE_APP_MODAL_SUMMARY_FEATURES =
  ENTERPRISE_PRICING_CONFIG.features.filter((f) =>
    _enterpriseModalSummaryKeys.has(f.key),
  );

/** Remaining enterprise rows shown after “See more” in /app modal. */
export const ENTERPRISE_APP_MODAL_EXTRA_FEATURES =
  ENTERPRISE_PRICING_CONFIG.features.filter(
    (f) => !_enterpriseModalSummaryKeys.has(f.key),
  );
