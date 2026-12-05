/**
 * Pure fallback route SEO metadata and date/region normalizers for Phase 7 support & company pages
 * (FAQ hub, Contact, User Manual, About). Kept aligned with each route's `layout.tsx` / `page.tsx`
 * `generateMetadata` so `WebPage.name` and `WebPage.description` match `<title>` and
 * `<meta name="description">` (spec: N26 · WebPage.name · WebPage.description).
 */
import { regions, type RegionCode } from "@/config/regions";

export interface RouteSeoFallback {
  readonly title: string;
  readonly description: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_WITH_OFFSET_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const ISO_DATETIME_PREFIX_RE = /^(\d{4}-\d{2}-\d{2})[T\s]/;
const FOUR_DIGIT_YEAR_RE = /\b(19|20)\d{2}\b/;

/** Map a CMS locale string (`"en"`, `"us"`, `"uk"`, …) to a `RegionCode`. */
export function normalizeRegionFromCmsLocale(
  cmsLocale?: string | null,
): RegionCode {
  const normalized = (cmsLocale || "en").trim().toLowerCase();
  if (!normalized || normalized === "en" || normalized === "global") {
    return "global";
  }
  return normalized in regions ? (normalized as RegionCode) : "global";
}

/**
 * Normalize a real CMS / legal update date into an ISO 8601 date (`YYYY-MM-DD`) or offset datetime
 * accepted by `isoDate`. Returns `undefined` for empty or unparseable values — never `"now"`.
 */
export function normalizeSchemaIsoDate(
  value?: string | null,
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (ISO_DATE_RE.test(trimmed) || ISO_DATETIME_WITH_OFFSET_RE.test(trimmed)) {
    return trimmed;
  }

  const prefixMatch = ISO_DATETIME_PREFIX_RE.exec(trimmed);
  if (prefixMatch?.[1]) {
    return prefixMatch[1];
  }

  if (FOUR_DIGIT_YEAR_RE.test(trimmed)) {
    const parsedUtcMs = Date.parse(`${trimmed} UTC`);
    if (Number.isFinite(parsedUtcMs)) {
      return new Date(parsedUtcMs).toISOString().slice(0, 10);
    }
    const parsedMs = Date.parse(trimmed);
    if (Number.isFinite(parsedMs)) {
      return new Date(parsedMs).toISOString().slice(0, 10);
    }
  }

  return undefined;
}

const FAQ_HUB_OVERRIDES: Partial<Record<RegionCode, RouteSeoFallback>> = {
  global: {
    title: "PineGen AI FAQ | Pine Script AI for TradingView",
    description:
      "Find answers about Pine Script AI for TradingView, including generation, real-time validation, pricing, subscriptions, and troubleshooting support.",
  },
  au: {
    title: "PineGen AI FAQ | Pine Script AI Questions Australia",
    description:
      "Got questions about PineGen? Find answers on Pine Script AI generation, TradingView compatibility, v6 support, pricing.",
  },
  sg: {
    title: "PineGen AI FAQ | Pine Script AI Generator for TradingView",
    description:
      "Answers to common PineGen AI questions on generating Pine Script for TradingView.",
  },
  uk: {
    title: "PineGen AI FAQ | Your Pine Script AI Questions Answered",
    description:
      "How PineGen AI works, pricing and plans, credits, privacy, Pine Script v6 and building TradingView strategies with AI.",
  },
  us: {
    title: "PineGen AI FAQ - Common Questions About Pine Script AI",
    description:
      "Find answers to questions related to PineGen AI. Learn about Pine Script generation, pricing and privacy policies.",
  },
};

/** Fallback meta title/description matching the 15 FAQ hub `layout.tsx` files. */
export function getFaqHubFallbackSeo(region: RegionCode): RouteSeoFallback {
  const override = FAQ_HUB_OVERRIDES[region];
  if (override) return override;

  const regionName = regions[region]?.name ?? "";
  return {
    title: `PineGen AI FAQ - Common Questions About Pine Script AI in ${regionName}`,
    description: `Find answers to questions related to PineGen AI in ${regionName}. Learn about Pine Script generation, pricing and policies.`,
  };
}

const CONTACT_OVERRIDES: Partial<Record<RegionCode, RouteSeoFallback>> = {
  global: {
    title: "Contact Us | PineGen AI Support",
    description:
      "Get in touch with the PineGen AI team for support, inquiries, or feedback.",
  },
  au: {
    title: "Contact PineGen AI Australia | Pine Script AI Support",
    description:
      "Need help with Pine Script AI? Contact PineGen AI. Support for Australian Pine Script users.",
  },
  sg: {
    title: "Contact PineGen AI | TradingView Pine Script Support",
    description:
      "Contact PineGen AI for help with Pine Script on TradingView. Email us or book a 1:1 call - 24/7 chat support.",
  },
  uk: {
    title: "Contact PineGen AI | Get Pine Script Support",
    description:
      "Got a question or running into an issue with PineGen AI? Chat with our team, email us or book a meeting.",
  },
  us: {
    title: "Contact PineGen AI | Help TradingView Pine Script Generation",
    description:
      "Need help with PineGen AI, Tradingview Pine Script strategy generation, validation errors, or subscriptions? Contact our support team for fast assistance and technical guidance.",
  },
};

/** Fallback meta title/description matching all 15 Contact routes (spec: N26). */
export function getContactFallbackSeo(region: RegionCode): RouteSeoFallback {
  const override = CONTACT_OVERRIDES[region];
  if (override) return override;

  const regionName = regions[region]?.name ?? "";
  return {
    title: `Contact PineGen AI | Support in ${regionName}`,
    description: `Need help with PineGen AI, TradingView Pine Script strategy generation, validation errors, or subscriptions in ${regionName}? Contact our support team.`,
  };
}

const USER_MANUAL_OVERRIDES: Partial<Record<RegionCode, RouteSeoFallback>> = {
  global: {
    title: "PineGen AI Documentation & User Guide",
    description:
      "Explore PineGen AI documentation to learn how to write better prompts, use features effectively, and build validated TradingView strategies with Pine Script AI.",
  },
  us: {
    title: "User Manual | PineGen AI (US)",
    description:
      "Learn how to use PineGen AI with our comprehensive user manual for US users.",
  },
};

/** Fallback meta title/description matching all 12 User Manual routes. */
export function getUserManualFallbackSeo(region: RegionCode): RouteSeoFallback {
  const override = USER_MANUAL_OVERRIDES[region];
  if (override) return override;

  const regionName = regions[region]?.name ?? "";
  return {
    title: `User Manual | PineGen AI (${regionName})`,
    description: `Learn how to use PineGen AI with our comprehensive user manual for ${regionName} users.`,
  };
}

/** Fallback meta title/description shared by `app/about-us/layout.tsx` and `app/about-us/page.tsx`. */
export const ABOUT_PAGE_FALLBACK_SEO: RouteSeoFallback = {
  title: "About PineGen AI | Our Story, Mission, Vision for Pine Script AI",
  description:
    "Discover the story behind PineGen AI, why we built a Pine Script AI platform, and our mission to simplify TradingView Pine Script Code generation for traders worldwide.",
};
