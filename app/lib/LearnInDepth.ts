/**
 * Learn in depth: section config for nav and `[slug]` routes (no index hub).
 * To ship a new article: set `contentReady`, set `page` to the matching loader, add a `case` in
 * `app/learn-in-depth/lib/fetchLearnInDepthBySection.ts` if it uses another Strapi endpoint (same flat fields).
 */

/** Section `page` key for future multi-loader setups (single Strapi shape today). */
export type LearnInDepthPageKind = "pineScriptFundamental";

export const LEARN_IN_DEPTH_SECTIONS = [
  {
    id: "pine-script-ai-fundamentals",
    title: "Pine Script AI Fundamentals",
    description:
      "Learn syntax, variables, indicators vs strategies basics and common errors.",
    metaTitle: "Learn Pine Script AI Fundamentals | PineGen AI Deep Dive",
    metaDescription:
      "Master the core syntax of Pine Script. A deep dive into variables, indicators, and common coding errors for TradingView.",
    accent: true,
    contentReady: true,
  },
  {
    id: "ai-powered-strategies",
    title: "AI-Powered Pine Script Strategies",
    description:
      "Generate strategies from idea to code with entries exits and optimization.",
    metaTitle: "AI-Powered Pine Script Strategies | Advanced Strategy Design",
    metaDescription:
      "A comprehensive guide to generating TradingView strategies using AI, covering everything from entry/exit logic to full optimization.",
    accent: false,
    contentReady: false,
  },
] as const;

export type LearnInDepthSectionId = (typeof LEARN_IN_DEPTH_SECTIONS)[number]["id"];

export type LearnInDepthSectionConfig = (typeof LEARN_IN_DEPTH_SECTIONS)[number];

export function getLearnInDepthSection(
  slug: string,
): LearnInDepthSectionConfig | undefined {
  return LEARN_IN_DEPTH_SECTIONS.find((s) => s.id === slug);
}