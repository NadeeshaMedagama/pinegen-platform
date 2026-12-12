import { ROUTES } from "@/lib/routes";
import { getAuthPublicOrigin } from "@/lib/publicSiteUrl";

/** Public homepage link - /r/CODE redirects and records click server-side. */
export function buildReferralSignupLink(
  referralCode: string,
  origin?: string,
): string {
  const base = (origin || getAuthPublicOrigin()).replace(/\/$/, "");
  const code = referralCode.trim().toUpperCase();
  return `${base}/r/${code}`;
}

/** Direct signup URL with query param (fallback / legacy). */
export function buildReferralSignupLinkDirect(
  referralCode: string,
  origin?: string,
): string {
  const base = (origin || getAuthPublicOrigin()).replace(/\/$/, "");
  const params = new URLSearchParams({ ref: referralCode.trim().toUpperCase() });
  return `${base}${ROUTES.SIGNUP}?${params.toString()}`;
}
