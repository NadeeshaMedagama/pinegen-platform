import getConfig from "@/app/utils/config";
import { isPricingPlanAvailable } from "@/app/lib/centralizedPricingPlans";
import { getPaddlePriceId } from "@/app/utils/paddlePriceMap";
import { ROUTES } from "@/lib/routes";
import {
  getUserSubscriptionSlot,
  isPricingCandidateCurrent,
  isPricingCandidateDisabled,
  PLAN_TIER_RANK,
  type PlanKey,
} from "@/lib/pricingPlanRules";

export type PaidPlanKey = "pro" | "business" | "enterprise";

export function normalizeAuthPackage(raw: unknown): PlanKey {
  const p = String(raw ?? "").toLowerCase();
  if (p === "pro" || p === "business" || p === "enterprise") return p;
  return "hobby";
}

/**
 * Send user to /app without Stripe/Paddle when:
 * - Intent matches current subscription exactly, or
 * - Intent is a downgrade (lower tier, or same tier with worse billing per pricing rules).
 */
export function shouldRedirectToAppWithoutCheckout(params: {
  userPackage: PlanKey;
  userBilling: "monthly" | "yearly";
  intentPlan: PaidPlanKey;
  intentYearly: boolean;
}): boolean {
  const slot = getUserSubscriptionSlot(
    true,
    params.userPackage,
    params.userBilling,
  );
  if (
    isPricingCandidateCurrent(slot, params.intentPlan, params.intentYearly)
  ) {
    return true;
  }
  if (PLAN_TIER_RANK[params.intentPlan] < PLAN_TIER_RANK[params.userPackage]) {
    return true;
  }
  if (PLAN_TIER_RANK[params.intentPlan] > PLAN_TIER_RANK[params.userPackage]) {
    return false;
  }
  return isPricingCandidateDisabled(
    slot,
    params.intentPlan,
    params.intentYearly,
  );
}

/**
 * @deprecated Prefer shouldRedirectToAppWithoutCheckout with resolved package/billing.
 */
export function shouldSkipCheckoutForCurrentSubscription(params: {
  isLoggedIn: boolean;
  userPackage: PlanKey | null | undefined;
  userBilling: "monthly" | "yearly" | null | undefined;
  intentPlan: PaidPlanKey;
  intentYearly: boolean;
}): boolean {
  if (!params.isLoggedIn) return false;
  if (params.userPackage == null) return false;
  return shouldRedirectToAppWithoutCheckout({
    userPackage: params.userPackage,
    userBilling: params.userBilling ?? "monthly",
    intentPlan: params.intentPlan,
    intentYearly: params.intentYearly,
  });
}

function hasPaddlePlanPriceIds(plan: PaidPlanKey): boolean {
  return (
    Boolean(getPaddlePriceId(plan, "monthly")) &&
    Boolean(getPaddlePriceId(plan, "yearly"))
  );
}

/**
 * Resolve checkout provider by plan + runtime config.
 * - Honors explicit CHECKOUT_PROVIDER when possible.
 * - Falls back to Stripe when Paddle is requested but plan price IDs are missing.
 * - In auto mode, prefers Stripe when publishable key is configured.
 */
export function resolveCheckoutProviderForPlan(
  plan: PaidPlanKey,
): "stripe" | "paddle" {
  const raw = getConfig().CHECKOUT_PROVIDER?.toLowerCase().trim();
  const hasPaddleIds = hasPaddlePlanPriceIds(plan);
  if (raw === "paddle") return hasPaddleIds ? "paddle" : "stripe";
  if (raw === "stripe") return "stripe";
  const stripeKey = getConfig().STRIPE_PUBLISHABLE_KEY?.trim();
  if (stripeKey) return "stripe";
  return hasPaddleIds ? "paddle" : "stripe";
}

export function buildPaddleCheckoutAbsoluteUrl(params: {
  plan: PaidPlanKey;
  billing: "monthly" | "yearly";
  email: string;
  returnPath?: string;
}): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const q = new URLSearchParams({
    plan: params.plan,
    billing: params.billing,
    email: params.email.trim(),
  });
  if (params.returnPath) {
    q.set("returnPath", params.returnPath);
  }
  return `${origin}${ROUTES.PADDLE_CHECKOUT}?${q.toString()}`;
}

export type UserBillingPackage = {
  package: PlanKey;
  billingType: "monthly" | "yearly";
};

/**
 * Reads subscription package + billing from backend (same source as pricing UIs).
 */
export async function fetchUserBillingPackage(
  apiBaseUrl: string,
  email: string,
): Promise<UserBillingPackage | null> {
  const base = apiBaseUrl.replace(/\/$/, "");
  if (!base || !email?.includes("@")) return null;
  try {
    const pkgRes = await fetch(
      `${base}/user-packages?email=${encodeURIComponent(email)}`,
      { cache: "no-store" },
    );
    if (!pkgRes.ok) return null;
    const pkgJson = await pkgRes.json();
    const pkgData = pkgJson?.data ?? pkgJson ?? null;
    const pkg = ((pkgData?.package ?? "hobby") as string).toLowerCase();
    const packageType: PlanKey =
      pkg === "pro" || pkg === "business" || pkg === "enterprise"
        ? pkg
        : "hobby";
    const billingType: "monthly" | "yearly" =
      pkgData?.billingType === "yearly" ? "yearly" : "monthly";
    return { package: packageType, billingType };
  } catch {
    return null;
  }
}

/** If checkout should not run (current plan or downgrade), send them to /app. */
export function tryRedirectIfAlreadySubscribed(params: {
  isLoggedIn: boolean;
  userPackage: PlanKey | null | undefined;
  userBilling: "monthly" | "yearly" | null | undefined;
  intentPlan: PaidPlanKey;
  intentYearly: boolean;
}): boolean {
  if (!params.isLoggedIn || params.userPackage == null) return false;
  if (
    !shouldRedirectToAppWithoutCheckout({
      userPackage: params.userPackage,
      userBilling: params.userBilling ?? "monthly",
      intentPlan: params.intentPlan,
      intentYearly: params.intentYearly,
    })
  ) {
    return false;
  }
  if (typeof window === "undefined") return false;
  window.location.href = ROUTES.APP;
  return true;
}

/** Paddle checkout for pro/business when CHECKOUT_PROVIDER is paddle. */
export function tryStartPaddleCheckout(params: {
  plan: PaidPlanKey;
  intentYearly: boolean;
  email: string;
  returnPath?: string;
}): boolean {
  if (!isPricingPlanAvailable(params.plan)) return false;
  if (resolveCheckoutProviderForPlan(params.plan) !== "paddle") return false;
  if (typeof window === "undefined") return false;
  window.location.assign(
    buildPaddleCheckoutAbsoluteUrl({
      plan: params.plan,
      billing: params.intentYearly ? "yearly" : "monthly",
      email: params.email,
      returnPath: params.returnPath,
    }),
  );
  return true;
}

/**
 * After login: resolve subscription from API (and optional auth fallback) so we
 * don't rely on stale React state. Returns true for current plan or downgrade.
 */
export async function shouldRedirectToAppAfterLoginIntent(params: {
  apiBaseUrl: string;
  email: string;
  intentPlan: PaidPlanKey | "hobby" | null;
  intentYearly: boolean;
  authPackageFallback?: unknown;
}): Promise<boolean> {
  if (!params.intentPlan || params.intentPlan === "hobby") return false;
  const sub = await fetchUserBillingPackage(params.apiBaseUrl, params.email);
  const pkg =
    sub?.package ??
    (params.authPackageFallback != null
      ? normalizeAuthPackage(params.authPackageFallback)
      : null);
  if (pkg == null) return false;
  const billing = sub?.billingType ?? "monthly";
  return shouldRedirectToAppWithoutCheckout({
    userPackage: pkg,
    userBilling: billing,
    intentPlan: params.intentPlan,
    intentYearly: params.intentYearly,
  });
}

/**
 * Best-effort subscription for pricing decisions (user-packages first, then /api/auth/user).
 */
export async function resolveUserSubscriptionSnapshot(
  apiBaseUrl: string,
  email: string,
): Promise<{ package: PlanKey; billing: "monthly" | "yearly" } | null> {
  const sub = await fetchUserBillingPackage(apiBaseUrl, email);
  if (sub) return { package: sub.package, billing: sub.billingType };
  try {
    const res = await fetch("/api/auth/user", {
      method: "GET",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.user?.email) return null;
    return {
      package: normalizeAuthPackage(data.user?.package),
      billing: "monthly",
    };
  } catch {
    return null;
  }
}
