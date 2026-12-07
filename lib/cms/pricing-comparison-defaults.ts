import type { PricingComparisonRowCms } from "./types";

export const DEFAULT_PRICING_COMPARISON_ROWS: PricingComparisonRowCms[] = [
  // Section: Usage & Access
  {
    label: "Usage & Access",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "Credits / Month",
    hobby: "5",
    pro: "50",
    business: "200",
    enterprise: "2500",
    values: ["5", "50", "200", "2500"],
  },
  {
    label: "Extra Credits Purchase",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },
  {
    label: "Multi-Language Interface",
    hobby: "y",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["y", "y", "y", "y"],
  },

  // Section: AI Generation Features
  {
    label: "AI Generation Features",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "AI Chat Refinement",
    hobby: "y",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["y", "y", "y", "y"],
  },

  // Section: Strategy Building Logic
  {
    label: "Strategy Building Logic",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "Multi-Indicator Support",
    hobby: "y",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["y", "y", "y", "y"],
  },
  {
    label: "Multi-Timeframe Logic",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },
  {
    label: "Custom Strategy Logic",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },
  {
    label: "Risk Management Logic",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },
  {
    label: "Strategy Alerts Logic",
    hobby: "n",
    pro: "n",
    business: "y",
    enterprise: "y",
    values: ["n", "n", "y", "y"],
  },
  {
    label: "Execution & Webhook Alerts",
    hobby: "n",
    pro: "n",
    business: "y",
    enterprise: "y",
    values: ["n", "n", "y", "y"],
  },

  // Section: Workspace Management
  {
    label: "Workspace Management",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "Active Projects",
    hobby: "1",
    pro: "5",
    business: "20",
    enterprise: "Unlimited",
    values: ["1", "5", "20", "Unlimited"],
  },
  {
    label: "Script Saving & Management",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },

  // Section: Testing & Optimization Analysis
  {
    label: "Testing & Optimization Analysis",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "Backtesting & Preview",
    hobby: "Limited",
    pro: "Unlimited",
    business: "Unlimited",
    enterprise: "Unlimited",
    values: ["Limited", "Unlimited", "Unlimited", "Unlimited"],
  },
  {
    label: "Code Explanation & Debugging",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },

  // Section: Support & Account Services
  {
    label: "Support & Account Services",
    sectionHeader: true,
    hobby: "",
    pro: "",
    business: "",
    enterprise: "",
    values: ["", "", "", ""],
  },
  {
    label: "Support Level",
    hobby: "Limited",
    pro: "Unlimited",
    business: "Priority + Unlimited",
    enterprise: "Best Priority Support",
    values: [
      "Limited",
      "Unlimited",
      "Priority + Unlimited",
      "Best Priority Support",
    ],
  },
  {
    label: "Dedicated Account Manager",
    hobby: "n",
    pro: "y",
    business: "y",
    enterprise: "y",
    values: ["n", "y", "y", "y"],
  },
];

function strVal(messages: Record<string, unknown> | null | undefined, path: string[]): string {
  if (!messages) return "";
  let cur: unknown = messages;
  for (const seg of path) {
    if (cur && typeof cur === "object" && seg in cur) {
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      return "";
    }
  }
  return typeof cur === "string" ? cur : "";
}

export function getDefaultPricingComparisonRows(
  messages?: Record<string, unknown> | null | undefined,
): PricingComparisonRowCms[] {
  if (!messages) return DEFAULT_PRICING_COMPARISON_ROWS;

  const r = (key: string) => strVal(messages, ["pricing", "comparison", "rows", key]);
  const s = (key: string) => strVal(messages, ["pricing", "comparison", "sections", key]);

  const limited = r("limited") || "Limited";
  const unlimited = r("unlimited") || "Unlimited";
  const priorityUnlimited = r("priorityUnlimited") || "Priority + Unlimited";
  const bestPrioritySupport = r("bestPrioritySupport") || "Best Priority Support";

  return [
    {
      label: s("usageAccess") || "Usage & Access",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("creditsPerMonth") || "Credits / Month",
      hobby: "5",
      pro: "50",
      business: "200",
      enterprise: "2500",
      values: ["5", "50", "200", "2500"],
    },
    {
      label: r("extraCreditsPurchase") || "Extra Credits Purchase",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },
    {
      label: r("multiLanguageInterface") || "Multi-Language Interface",
      hobby: "y",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["y", "y", "y", "y"],
    },

    {
      label: s("aiGenerationFeatures") || "AI Generation Features",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("aiChatRefinement") || "AI Chat Refinement",
      hobby: "y",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["y", "y", "y", "y"],
    },

    {
      label: s("strategyBuildingLogic") || "Strategy Building Logic",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("multiIndicatorSupport") || "Multi-Indicator Support",
      hobby: "y",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["y", "y", "y", "y"],
    },
    {
      label: r("multiTimeframeLogic") || "Multi-Timeframe Logic",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },
    {
      label: r("customStrategyLogic") || "Custom Strategy Logic",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },
    {
      label: r("riskManagementLogic") || "Risk Management Logic",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },
    {
      label: r("strategyAlertsLogic") || "Strategy Alerts Logic",
      hobby: "n",
      pro: "n",
      business: "y",
      enterprise: "y",
      values: ["n", "n", "y", "y"],
    },
    {
      label: r("executionWebhookAlerts") || "Execution & Webhook Alerts",
      hobby: "n",
      pro: "n",
      business: "y",
      enterprise: "y",
      values: ["n", "n", "y", "y"],
    },

    {
      label: s("workspaceManagement") || "Workspace Management",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("activeProjects") || "Active Projects",
      hobby: "1",
      pro: "5",
      business: "20",
      enterprise: unlimited,
      values: ["1", "5", "20", "Unlimited"],
    },
    {
      label: r("scriptSavingManagement") || "Script Saving & Management",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },

    {
      label: s("testingOptimizationAnalysis") || "Testing & Optimization Analysis",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("backtestingPreview") || "Backtesting & Preview",
      hobby: limited,
      pro: unlimited,
      business: unlimited,
      enterprise: unlimited,
      values: [limited, unlimited, unlimited, unlimited],
    },
    {
      label: r("codeExplanationDebugging") || "Code Explanation & Debugging",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },

    {
      label: s("supportAccountServices") || "Support & Account Services",
      sectionHeader: true,
      hobby: "",
      pro: "",
      business: "",
      enterprise: "",
      values: ["", "", "", ""],
    },
    {
      label: r("supportLevel") || "Support Level",
      hobby: limited,
      pro: unlimited,
      business: priorityUnlimited,
      enterprise: bestPrioritySupport,
      values: [limited, unlimited, priorityUnlimited, bestPrioritySupport],
    },
    {
      label: r("dedicatedAccountManager") || "Dedicated Account Manager",
      hobby: "n",
      pro: "y",
      business: "y",
      enterprise: "y",
      values: ["n", "y", "y", "y"],
    },
  ];
}
