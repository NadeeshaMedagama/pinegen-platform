import { normalizePath } from "@/lib/urls/normalize";

export const ROUTES = {
  // Public routes
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  REGISTER: "/register",

  // Application routes
  APP: "/app",
  AFFILIATES: "/partner-program",
  AFFILIATES_DASHBOARD: "/partner-program/dashboard",
  REFERRAL_DASHBOARD: "/earn-credit/dashboard",
  REFERRALS_PUBLIC: "/earn-credit",
  GENERATE: "/trial",

  // Content pages
  FEATURES: "/features",
  PRICING: "/pricing",
  /** @deprecated Use RESOURCES. Redirects from /blog to /resources. */
  BLOG: "/blog",
  RESOURCES: "/resources",
  /** Path prefix for article URLs (`/learn-in-depth/:slug`). Bare `/learn-in-depth` redirects. */
  LEARN_IN_DEPTH: "/learn-in-depth",
  RESOURCE_CASE_STUDY: "/resources/pine-script-user-case-studies",
  SUPPORT: "/help-center/support",
  MANUAL: "/help-center/user-manual",
  CONTACT: "/help-center/contact-us",
  FAQ: "/help-center/frequently-asked-questions",
  HELP_CENTER: "/help-center",

  // Information pages
  PRIVACY: "/privacy",
  TERMS: "/terms",
  TERMS_OF_SERVICE: "/terms-and-conditions",
  REFUND: "/refund",
  About_Us: "/about-us",

  // Payment routes
  /** @deprecated Custom payment page removed; use PRICING to start checkout. */
  PAYMENT: "/pricing",
  PAYMENT_SUCCESS: "/payment/success",
  PAYMENT_FAILED: "/payment-failed",
  /** Paddle checkout (embedded iframe + skeleton). */
  PADDLE_CHECKOUT: "/paddle-checkout",
  PAYMENT_RESULT: "/payment-result",

  /** Post-auth questionnaire (account questionnaire persisted on the customer). */
  ONBOARDING: "/onboarding",

  /**
   * Active geo-region base paths.
   * Legacy language locale paths (de/fr/hi/it/zh) are archived under
   * archive/legacy-locale-pages/ and 301-redirect to their global equivalents.
   */
  REGION: {
    US:     "/us",
    UK:     "/uk",
    AU:     "/au",
    SG:     "/sg",
    GCC:    "/ar",
    TR:     "/tr",
    CA:     "/ca",
    SA:     "/sa",
    AE:     "/ae",
    ZA:     "/za",
    PH:     "/ph",
    TH:     "/th",
    PL:     "/pl",
    NL:     "/nl",
    FR:     "/fr",
    GLOBAL: "/",
  },

  // Other routes
  STATUS: "/status",
  LANDING: "/landing",
  /** HTML site map (footer only); XML lives at /sitemap.xml */
  SITEMAP_PAGE: "/sitemap",

  // Activation route
  ACTIVATE: "/activate",

  // Payment sub-routes
  PAYMENT_PAGE_SUCCESS: "/payment/success",
} as const;

/**
 * Helper function to build dynamic routes with parameters.
 * Returned paths follow the site-wide no-trailing-slash policy.
 */
export const buildRoute = (
  template: string,
  params: Record<string, string>,
): string => {
  let route = template;
  for (const [key, value] of Object.entries(params)) {
    route = route.replace(`[${key}]`, value);
  }
  return normalizePath(route);
};

/**
 * Dynamic route templates
 */
export const DYNAMIC_ROUTES = {
  /** @deprecated Use RESOURCES_POST. */
  BLOG_POST: "/blog/[slug]",
  /** @deprecated Use RESOURCES_CATEGORY_POST. */
  RESOURCES_POST: "/resources/[slug]",
  RESOURCES_CATEGORY_POST: "/resources/[category]/[slug]",
  MANUAL_CATEGORY: "/manual/[category]",
} as const;

/**
 * Route helpers for common operations
 */
export const routeHelpers = {
  // Generate routes
  generateWithPrompt: (prompt: string): string =>
    `${ROUTES.GENERATE}?prompt=${encodeURIComponent(prompt)}`,

  // Resources (formerly blog) routes
  blogPost: (slug: string, category?: string): string =>
    category
      ? buildRoute(DYNAMIC_ROUTES.RESOURCES_CATEGORY_POST, { category, slug })
      : buildRoute(DYNAMIC_ROUTES.RESOURCES_POST, { slug }),
  resourcesPost: (slug: string, category?: string): string =>
    category
      ? buildRoute(DYNAMIC_ROUTES.RESOURCES_CATEGORY_POST, { category, slug })
      : buildRoute(DYNAMIC_ROUTES.RESOURCES_POST, { slug }),

  /** @deprecated Manual uses /user-manual without subpaths now. */
  manualCategory: (category: string): string =>
    ROUTES.MANUAL,

  // Authentication redirects
  loginRedirect: (returnUrl?: string): string =>
    returnUrl
      ? `${ROUTES.LOGIN}?returnUrl=${encodeURIComponent(returnUrl)}`
      : ROUTES.LOGIN,

  signupRedirect: (returnUrl?: string): string =>
    returnUrl
      ? `${ROUTES.SIGNUP}?returnUrl=${encodeURIComponent(returnUrl)}`
      : ROUTES.SIGNUP,

  /** Marketing email CTA → Pricing Plans modal in /app */
  marketingUpgradeCta: (): string => "/go/upgrade",
};

/**
 * Route validation helpers
 */
export const routeValidators = {
  isPublicRoute: (path: string): boolean => {
    const publicRoutes = [
      ROUTES.HOME,
      ROUTES.LOGIN,
      ROUTES.SIGNUP,
      ROUTES.REGISTER,
      ROUTES.FEATURES,
      ROUTES.PRICING,
      ROUTES.BLOG,
      ROUTES.RESOURCES,
      ROUTES.LEARN_IN_DEPTH,
      ROUTES.SUPPORT,
      ROUTES.MANUAL,
      ROUTES.CONTACT,
      ROUTES.FAQ,
      ROUTES.PRIVACY,
      ROUTES.TERMS,
      ROUTES.TERMS_OF_SERVICE,
      ROUTES.REFUND,
      ...Object.values(ROUTES.REGION),
      "/de",
      "/fr",
      "/hi",
      "/it",
      "/zh",
    ] as string[];

    return (
      publicRoutes.includes(path) ||
      path.startsWith("/blog/") ||
      path.startsWith("/resources/") ||
      path.startsWith("/learn-in-depth/") ||
      path.startsWith("/help-center/") ||
      path.startsWith("/user-manual/") ||
      /^\/(us|uk|au|sg|ar|tr|ca|sa|ae|za|ph|th|pl|nl|fr|de|hi|it|zh)\/user-manual(\/|$)/.test(path)
    );
  },

  isAuthRoute: (path: string): boolean => {
    const authRoutes = [
      ROUTES.LOGIN,
      ROUTES.SIGNUP,
      ROUTES.REGISTER,
    ] as string[];
    return authRoutes.includes(path);
  },

  isDashboardRoute: (path: string): boolean => {
    return path.startsWith("/app");
  },
};

export default ROUTES;
