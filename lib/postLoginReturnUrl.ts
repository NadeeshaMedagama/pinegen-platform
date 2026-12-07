/**
 * URLs allowed for returnUrl after email login and Google OAuth.
 * Includes /pricing and the landing home (/) with optional ?plan=&billing= so users can resume checkout.
 */
import { ROUTES } from "@/lib/routes";
import { GCC_ARABIC_LANDING_PATH, REGION_BASE_PATHS } from "@/lib/geo/geo-constants";

const LANDING_LOCALE_ROOTS = new Set([
  GCC_ARABIC_LANDING_PATH,
  "/de",
  "/fr",
  "/hi",
  "/it",
  "/zh",
]);

function isLandingHomePath(pathname: string): boolean {
  if (pathname === "/") return true;
  return LANDING_LOCALE_ROOTS.has(pathname);
}

function isValidPricingResumeQuery(search: string): boolean {
  if (!search || search === "?") return true;

  const params = new URLSearchParams(search.slice(1));
  const plan = params.get("plan");
  const billing = params.get("billing");
  if (!plan && !billing) return true;

  const validPlan =
    plan === "hobby" || plan === "pro" || plan === "business";
  const validBilling =
    !billing || billing === "monthly" || billing === "yearly";

  return validPlan && validBilling;
}

export function isAllowedPostLoginReturnUrl(returnUrl: string): boolean {
  if (!returnUrl || typeof returnUrl !== "string") return false;
  const trimmed = returnUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;

  const q = trimmed.indexOf("?");
  const pathname = q === -1 ? trimmed : trimmed.slice(0, q);
  const search = q === -1 ? "" : trimmed.slice(q);

  if (pathname === "/app" || pathname.startsWith("/app/")) return true;
  if (
    pathname === ROUTES.REFERRAL_DASHBOARD ||
    pathname.startsWith(`${ROUTES.REFERRAL_DASHBOARD}/`) ||
    pathname === ROUTES.AFFILIATES_DASHBOARD ||
    pathname.startsWith(`${ROUTES.AFFILIATES_DASHBOARD}/`) ||
    pathname === "/affiliates/dashboard" ||
    pathname.startsWith("/affiliates/dashboard/") ||
    pathname === "/referrals/dashboard" ||
    pathname.startsWith("/referrals/dashboard/") ||
    pathname === "/partner-program/dashboard" ||
    pathname.startsWith("/partner-program/dashboard/") ||
    pathname === ROUTES.AFFILIATES ||
    pathname === "/affiliates"
  ) {
    return true;
  }
  if (pathname.startsWith("/auth/google/complete")) return true;
  if (pathname === "/payment-failed" || pathname.startsWith("/payment-failed"))
    return true;

  const regionalPricings = Object.values(REGION_BASE_PATHS).map(base => `${base}/pricing`);
  if (pathname === "/pricing" || regionalPricings.includes(pathname)) {
    return isValidPricingResumeQuery(search);
  }

  if (pathname === "/onboarding") return true;

  if (isLandingHomePath(pathname)) {
    return isValidPricingResumeQuery(search);
  }

  return false;
}

export function sanitizeAllowedReturnPath(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || !isAllowedPostLoginReturnUrl(trimmed)) return undefined;
  return trimmed;
}

/** Post-checkout redirect; falls back to /app when returnPath is missing or invalid. */
export function resolvePaymentSuccessRedirect(returnPath?: string | null): string {
  const fallback = "/app?payment=success";
  const safe = sanitizeAllowedReturnPath(returnPath ?? undefined);
  if (!safe) return fallback;
  return safe.includes("?") ? `${safe}&payment=success` : `${safe}?payment=success`;
}
