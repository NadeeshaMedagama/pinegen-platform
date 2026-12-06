/**
 * Resource page section IDs and labels for header dropdown and anchor navigation.
 * Keep in sync with section IDs on app/resources/page.tsx.
 */
export const RESOURCE_SECTIONS = [
  {
    id: "pine-script-user-case-studies",
    title: "Pine Script User Case Studies",
    description:
      "Real Pine Script strategy examples, backtests, and trader results.",
    metaTitle: "PineGen AI | Pine Script Case Studies & Real Results",
    metaDescription:
      "See real Pine Script case studies from PineGen AI users. Discover how traders build, test, and improve TradingView strategies with AI.",
    /** First item uses accent color in dropdown */
    accent: true,
  },
  {
    id: "pinegen-ai-user-guides",
    title: "PineGen AI User Guides",
    description: "How to create Pine Script strategies with AI on TradingView.",
    metaTitle: "PineGen AI User Guides | How to Use PineGen AI",
    metaDescription:
      "Explore PineGen AI user guides to learn setup, prompt writing, strategy generation, backtesting, and workflow tips for TradingView users.",
    accent: false,
  },
  {
    id: "pine-script-strategies",
    title: "Pine Script Strategies",
    description:
      "TradingView Pine Script strategies, setups, and backtesting ideas.",
    metaTitle: "PineGen AI | Pine Script Strategies for TradingView",
    metaDescription:
      "Explore Pine Script strategies for TradingView with PineGen AI. Build, test, and refine automated trading strategies faster with AI-generated code.",
    accent: false,
  },
  {
    id: "pinegen-ai-blogs",
    title: "PineGen AI Blogs",
    description:
      "Practical content for learning, building, comparing, and growing with PineGen AI.",
    metaTitle: "PineGen AI Blogs | Pine Script & TradingView Tips",
    metaDescription:
      "Read the PineGen AI blog for Pine Script tutorials, TradingView strategy tips, AI coding guides, and practical trading automation insights.",
    accent: false,
  },
] as const;

export type ResourceSectionId = (typeof RESOURCE_SECTIONS)[number]["id"];
