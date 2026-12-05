import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";
import { SITE_MAP_LOCALE_CODES } from "@/app/lib/sitemap/discoverAppRoutesCore";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import { layoutSeedForPath } from "@/lib/cms/route-seo-layout-seeds.generated";
import type { RouteSeoPayload } from "@/lib/cms/types";
import {
  DEFAULT_HOME_META_DESCRIPTION,
  DEFAULT_HOME_META_TITLE,
} from "@/lib/cms/home-metadata-defaults";
import { GEO_REGION_CODES } from "@/config/regions";

const LOCALE_SET = new Set<string>(SITE_MAP_LOCALE_CODES);

/** Matches `app/contact-us/layout.tsx` ROUTE_META (used for /contact-us and locale contact routes). */
const CONTACT_US_DEFAULT: Pick<
  RouteSeoPayload,
  "metaTitle" | "metaDescription"
> = {
  metaTitle: "Contact PineGen AI | Help TradingView Pine Script Generation",
  metaDescription:
    "Need help with PineGen AI, Tradingview Pine Script strategy generation, validation errors, or subscriptions? Contact our support team for fast assistance and technical guidance.",
};

const REGION_ROUTE_SEO_DEFAULTS: Record<
  string,
  Pick<RouteSeoPayload, "metaTitle" | "metaDescription">
> = {
  "/us/contact-us": {
    metaTitle: "Have Questions? Contact PineGen AI",
    metaDescription:
      "Have questions about PineGen AI? Contact our team via email or meeting. We're here to help with technical issues, billing, and feature inquiries.",
  },
  "/us/frequently-asked-questions": {
    metaTitle: "PineGen AI FAQ - Common Questions About Pine Script AI",
    metaDescription:
      "Find answers to questions related to PineGen AI. Learn about Pine Script generation, pricing and privacy policies.",
  },
  "/us/pricing": {
    metaTitle: "PineGen AI Pricing | Simple Plans, Powerful Features",
    metaDescription:
      "Explore PineGen AI flexible pricing plans. Get AI-powered Pine Script code generation at a price point that fits your goals. Plans starting at $39.",
  },
  "/uk/contact-us": {
    metaTitle: "Contact PineGen AI | Get Pine Script Support",
    metaDescription:
      "Got a question or running into an issue with PineGen AI? Chat with our team, email us or book a meeting.",
  },
  "/uk/frequently-asked-questions": {
    metaTitle: "PineGen AI FAQ | Your Pine Script AI Questions Answered",
    metaDescription:
      "How PineGen AI works, pricing and plans, credits, privacy, Pine Script v6 and building TradingView strategies with AI.",
  },
  "/uk/pricing": {
    metaTitle: "PineGen AI Pricing | Plans for Every Pine Script Need",
    metaDescription:
      "See what each PineGen AI plan offers. Start free, then move up to Pro or Business.",
  },
  "/au/contact-us": {
    metaTitle: "Contact PineGen AI Australia | Pine Script AI Support",
    metaDescription:
      "Need help with Pine Script AI? Contact PineGen AI. Support for Australian Pine Script users.",
  },
  "/au/frequently-asked-questions": {
    metaTitle: "PineGen AI FAQ | Pine Script AI Questions Australia",
    metaDescription:
      "Got questions about PineGen? Find answers on Pine Script AI generation, TradingView compatibility, v6 support, pricing.",
  },
  "/au/pricing": {
    metaTitle: "PineGen AI Pricing Australia | Pine Script AI Plans",
    metaDescription:
      "Affordable Pine Script AI plans for Australian traders. Less than your TradingView subscription.",
  },
  "/sg/contact-us": {
    metaTitle: "Contact PineGen AI | TradingView Pine Script Support",
    metaDescription:
      "Contact PineGen AI for help with Pine Script on TradingView. Email us or book a 1:1 call - 24/7 chat support.",
  },
  "/sg/frequently-asked-questions": {
    metaTitle: "PineGen AI FAQ | Pine Script AI Generator for TradingView",
    metaDescription:
      "Answers to common PineGen AI questions on generating Pine Script for TradingView.",
  },
  "/sg/pricing": {
    metaTitle: "PineGen AI Pricing & Plans | Pine Script AI Generator",
    metaDescription:
      "See PineGen AI pricing - free, Pro and Business plans. No coding needed. Start free today.",
  },
};

function heuristicTitle(pathname: string): string {
  const n = normalizeMarketingPathname(pathname);
  const segments = n.split("/").filter(Boolean);
  const last = segments[segments.length - 1] ?? "";
  const pretty = last
    ? last
        .split("-")
        .map((w) =>
          w.length ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w,
        )
        .join(" ")
    : "Home";
  return `PineGen AI | ${pretty}`.slice(0, 200);
}

/** `/resources/{sectionId}` and `/{locale}/resources/{sectionId}` from RESOURCE_SECTIONS. */
function resourceCategorySeed(
  pathname: string,
): Pick<RouteSeoPayload, "metaTitle" | "metaDescription"> | null {
  const n = normalizeMarketingPathname(pathname);
  const parts = n.split("/").filter(Boolean);
  if (parts.length === 2 && parts[0] === "resources") {
    const sec = RESOURCE_SECTIONS.find((s) => s.id === parts[1]);
    if (sec) {
      return {
        metaTitle: sec.metaTitle,
        metaDescription: sec.metaDescription,
      };
    }
    return null;
  }
  if (
    parts.length === 3 &&
    LOCALE_SET.has(parts[0]!) &&
    parts[1] === "resources"
  ) {
    const sec = RESOURCE_SECTIONS.find((s) => s.id === parts[2]);
    if (sec) {
      return {
        metaTitle: sec.metaTitle,
        metaDescription: sec.metaDescription,
      };
    }
  }
  return null;
}

/** `/{locale}/resources` hub - same copy as English `/resources` layout. */
function localizedResourceHubSeed(
  pathname: string,
): Pick<RouteSeoPayload, "metaTitle" | "metaDescription"> | null {
  const n = normalizeMarketingPathname(pathname);
  const parts = n.split("/").filter(Boolean);
  if (
    parts.length === 2 &&
    LOCALE_SET.has(parts[0]!) &&
    parts[1] === "resources"
  ) {
    return layoutSeedForPath("/resources");
  }
  return null;
}

function contactUsPathsSeed(
  pathname: string,
): Pick<RouteSeoPayload, "metaTitle" | "metaDescription"> | null {
  const n = normalizeMarketingPathname(pathname);
  if (n === "/contact-us") {
    return layoutSeedForPath("/contact-us") ?? CONTACT_US_DEFAULT;
  }
  const regionalContactUsPattern = new RegExp(
    `^\\/(${GEO_REGION_CODES.join("|")})\\/contact-us$`,
  );
  if (regionalContactUsPattern.test(n)) {
    return layoutSeedForPath(n) ?? CONTACT_US_DEFAULT;
  }
  return null;
}

/**
 * Starter SEO row when Supabase has no document yet (editor + bulk API).
 * Prefers extracted layout metadata, then resource hub/sections, then contact fallbacks, then a short heuristic title.
 */
export function defaultRouteSeoFromPathname(pathname: string): RouteSeoPayload {
  const n = normalizeMarketingPathname(pathname);
  if (n === "/") {
    return {
      metaTitle: DEFAULT_HOME_META_TITLE,
      metaDescription: DEFAULT_HOME_META_DESCRIPTION,
    };
  }
  const fromRegionRoute = REGION_ROUTE_SEO_DEFAULTS[n];
  if (fromRegionRoute) {
    return { ...fromRegionRoute };
  }
  const fromLayout = layoutSeedForPath(n);
  if (fromLayout) {
    return { ...fromLayout };
  }
  const fromContact = contactUsPathsSeed(n);
  if (fromContact) {
    return { ...fromContact };
  }
  const fromLocResourceHub = localizedResourceHubSeed(n);
  if (fromLocResourceHub) {
    return { ...fromLocResourceHub };
  }
  const fromResourceCategory = resourceCategorySeed(n);
  if (fromResourceCategory) {
    return { ...fromResourceCategory };
  }
  return {
    metaTitle: heuristicTitle(n),
    metaDescription: "",
  };
}
