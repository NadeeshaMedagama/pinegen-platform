/**
 * Curated blog slugs (production pinegen.ai /blog/{slug}) shown first on /resources
 * when those entries exist in Strapi. Order is display priority (not publish date).
 */
export const FEATURED_RESOURCE_SLUGS_ORDER = [
  "visualizing-custom-data-in-tradingview",
  "best-no-code-pine-script-generation-tool-a-real-user-In-depth-perspective",
  "what-is-the-best-ai-for-pine-script",
  "How-Has-Pine-Script-Evolved-Over-Time-and-Where-Is-it-Headed-Next",
  "Tips-and-Tricks-fo-Effective-Prompting",
  "Build-Session-Based-Trading-Strategies-Without-Writing-a-Single-Line-of-Code",
  "ai-tools-speed-up-pine-coding-workflow",
] as const;

const norm = (s: string) => String(s || "").trim().toLowerCase();

const featuredRank = new Map<string, number>(
  FEATURED_RESOURCE_SLUGS_ORDER.map((slug, i) => [norm(slug), i]),
);

/** Lower index = higher priority; -1 = not featured */
export function getFeaturedResourceRank(slug: string | null | undefined): number {
  if (!slug) return -1;
  return featuredRank.has(norm(slug)) ? featuredRank.get(norm(slug))! : -1;
}
