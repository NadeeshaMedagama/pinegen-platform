/**
 * Regional prefixes must not host global-only app/auth routes.
 * Merged into next.config redirects and proxy runtime redirects.
 */

const GCC_ARABIC_LANDING_PATH = "/ar";

const LOCALE_REDIRECT_PREFIXES = [
  "ar",
  "de",
  "fr",
  "hi",
  "it",
  "zh",
  "us",
  "uk",
  "au",
  "sg",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
];

const GLOBAL_LOCALE_COLLAPSE_EXACT = [
  "/signup",
  "/login",
  "/register",
  "/app",
  "/payment",
  "/payment-failed",
  "/payment-result",
  "/paddle-checkout",
  "/forgot-password",
  "/activate",
  "/email-unsubscribe",
];

function buildLocaleGlobalRedirects() {
  const rules = [];

  for (const locale of LOCALE_REDIRECT_PREFIXES) {
    for (const path of GLOBAL_LOCALE_COLLAPSE_EXACT) {
      // /register and /forgot-password redirect straight to / (avoid 2-hop chains).
      const directGlobalTarget =
        path === "/register" || path === "/forgot-password" ? "/" : path;
      const destination =
        locale === "ar" && path !== "/signup"
          ? GCC_ARABIC_LANDING_PATH
          : directGlobalTarget;
      rules.push({
        source: `/${locale}${path}`,
        destination,
        statusCode: 301,
      });
      rules.push({
        source: `/${locale}${path}/`,
        destination,
        statusCode: 301,
      });
    }

    rules.push({
      source: `/${locale}/app/:path*`,
      destination: locale === "ar" ? GCC_ARABIC_LANDING_PATH : "/app/:path*",
      statusCode: 301,
    });
    rules.push({
      source: `/${locale}/signup/:path*`,
      destination: "/signup/:path*",
      statusCode: 301,
    });
    rules.push({
      source: `/${locale}/login/:path*`,
      destination:
        locale === "ar" ? GCC_ARABIC_LANDING_PATH : "/login/:path*",
      statusCode: 301,
    });
  }

  return rules;
}

module.exports = {
  LOCALE_REDIRECT_PREFIXES,
  GLOBAL_LOCALE_COLLAPSE_EXACT,
  buildLocaleGlobalRedirects,
};
