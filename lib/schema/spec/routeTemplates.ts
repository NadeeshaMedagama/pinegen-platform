/**
 * Authoritative map of all 134 `app/<route>/page.tsx` files to their schema template or `"none"`
 * (spec: Appendix A · A10 Coverage Test 1).
 *
 * Counts verified against `schema-attributes-tree.html`:
 * - 100 schema routes: 16 home, 15 features, 15 pricing, 15 faqHub, 15 contact,
 *   12 userManual, 1 about, 6 info, 2 collection, 2 article, 1 author
 * - 34 non-schema routes: 13 redirects, 21 app/account screens
 */
import type { ArticleVariant, TemplateId } from "@/lib/schema/core/types";

export type RouteSchemaAssignment =
  | {
      readonly routeFile: string;
      readonly template: Exclude<TemplateId, "article">;
    }
  | {
      readonly routeFile: string;
      readonly template: "article";
      readonly variant: ArticleVariant;
    }
  | {
      readonly routeFile: string;
      readonly template: "none";
      readonly reason: "redirect" | "app";
    };

const REGIONAL_ALL = [
  "ae",
  "au",
  "ca",
  "fr",
  "nl",
  "ph",
  "pl",
  "sa",
  "sg",
  "th",
  "tr",
  "uk",
  "us",
  "za",
] as const;

const REGIONAL_USER_MANUAL = [
  "ae",
  "ca",
  "fr",
  "nl",
  "ph",
  "pl",
  "sa",
  "th",
  "tr",
  "us",
  "za",
] as const;

const REDIRECT_ROUTES: readonly RouteSchemaAssignment[] = [
  { routeFile: "app/affiliates/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/affiliates/dashboard/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/earn-credits/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/forgot-password/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/help-center/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/payment-success/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/pine-scripts-ai/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/pine-scripts-ai-ar/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/referrals/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/referrals/dashboard/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/terms/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/terms-of-service/page.tsx", template: "none", reason: "redirect" },
  { routeFile: "app/trial/page.tsx", template: "none", reason: "redirect" },
];

const APP_SCREEN_ROUTES: readonly RouteSchemaAssignment[] = [
  { routeFile: "app/activate/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/app/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/auth/google/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/auth/google/complete/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/cms-editor-space/[[...path]]/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/earn-credit/dashboard/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/email-unsubscribe/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/login/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/onboarding/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/onboarding/preview/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/paddle-checkout/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/partner-program/dashboard/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/payment/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/payment-failed/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/payment-result/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/payment/success/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/signup/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/signup/success/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/signup/verified/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/sitemap/page.tsx", template: "none", reason: "app" },
  { routeFile: "app/status/page.tsx", template: "none", reason: "app" },
];

export const ROUTE_TEMPLATE_ASSIGNMENTS: readonly RouteSchemaAssignment[] = [
  // Home (16)
  { routeFile: "app/page.tsx", template: "home" },
  { routeFile: "app/ar/page.tsx", template: "home" },
  ...REGIONAL_ALL.map(
    (region): RouteSchemaAssignment => ({ routeFile: `app/${region}/page.tsx`, template: "home" }),
  ),

  // Features (15)
  { routeFile: "app/features/page.tsx", template: "features" },
  ...REGIONAL_ALL.map(
    (region): RouteSchemaAssignment => ({
      routeFile: `app/${region}/features/page.tsx`,
      template: "features",
    }),
  ),

  // Pricing (15)
  { routeFile: "app/pricing/page.tsx", template: "pricing" },
  ...REGIONAL_ALL.map(
    (region): RouteSchemaAssignment => ({
      routeFile: `app/${region}/pricing/page.tsx`,
      template: "pricing",
    }),
  ),

  // FAQ hub (15)
  { routeFile: "app/help-center/frequently-asked-questions/page.tsx", template: "faqHub" },
  ...REGIONAL_ALL.map(
    (region): RouteSchemaAssignment => ({
      routeFile: `app/${region}/frequently-asked-questions/page.tsx`,
      template: "faqHub",
    }),
  ),

  // Contact (15)
  { routeFile: "app/help-center/contact-us/page.tsx", template: "contact" },
  ...REGIONAL_ALL.map(
    (region): RouteSchemaAssignment => ({
      routeFile: `app/${region}/contact-us/page.tsx`,
      template: "contact",
    }),
  ),

  // User manual (12)
  { routeFile: "app/help-center/user-manual/page.tsx", template: "userManual" },
  ...REGIONAL_USER_MANUAL.map(
    (region): RouteSchemaAssignment => ({
      routeFile: `app/${region}/user-manual/page.tsx`,
      template: "userManual",
    }),
  ),

  // About (1)
  { routeFile: "app/about-us/page.tsx", template: "about" },

  // Info (6)
  { routeFile: "app/earn-credit/page.tsx", template: "info" },
  { routeFile: "app/help-center/support/page.tsx", template: "info" },
  { routeFile: "app/partner-program/page.tsx", template: "info" },
  { routeFile: "app/privacy/page.tsx", template: "info" },
  { routeFile: "app/refund/page.tsx", template: "info" },
  { routeFile: "app/terms-and-conditions/page.tsx", template: "info" },

  // Collection (2)
  { routeFile: "app/resources/page.tsx", template: "collection" },
  { routeFile: "app/resources/[slug]/page.tsx", template: "collection" },

  // Article (2)
  { routeFile: "app/resources/[slug]/[postSlug]/page.tsx", template: "article", variant: "blogPost" },
  { routeFile: "app/learn-in-depth/[slug]/page.tsx", template: "article", variant: "guide" },

  // Author (1)
  { routeFile: "app/resources/authors/[slug]/page.tsx", template: "author" },

  // No page schema (34)
  ...REDIRECT_ROUTES,
  ...APP_SCREEN_ROUTES,
];

export const SCHEMA_ROUTE_COUNT = 100;
export const NO_SCHEMA_ROUTE_COUNT = 34;
export const TOTAL_ROUTE_COUNT = 134;
