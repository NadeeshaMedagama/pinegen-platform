import { ROUTES, routeHelpers } from "@/lib/routes";

/** Query keys that open the Pricing Plans modal on /app */
export const APP_MODAL_PARAM = "modal";
export const APP_MODAL_UPGRADE_VALUE = "upgrade";
export const APP_UPGRADE_LEGACY_PARAM = "upgrade";

/** Canonical marketing CTA path for email campaigns */
export const MARKETING_UPGRADE_CTA_PATH = "/go/upgrade";

/** `/app?modal=upgrade` (legacy alias: `?upgrade=true`) */
export function buildAppUpgradeModalPath(): string {
  const params = new URLSearchParams();
  params.set(APP_MODAL_PARAM, APP_MODAL_UPGRADE_VALUE);
  return `${ROUTES.APP}?${params.toString()}`;
}

export function shouldOpenPricingPlansModal(params: URLSearchParams): boolean {
  const modal = params.get(APP_MODAL_PARAM)?.trim().toLowerCase();
  if (modal === APP_MODAL_UPGRADE_VALUE) return true;

  const legacyUpgrade = params.get(APP_UPGRADE_LEGACY_PARAM)?.trim().toLowerCase();
  return legacyUpgrade === "true" || legacyUpgrade === "1";
}

export function stripAppUpgradeModalParamsFromUrl(url: URL): void {
  url.searchParams.delete(APP_MODAL_PARAM);
  url.searchParams.delete(APP_UPGRADE_LEGACY_PARAM);
}

/** Preserve UTM (and other) params when redirecting through auth */
export function appendPreservedQueryParams(
  target: URLSearchParams,
  source: URLSearchParams,
  omitKeys: string[] = [APP_MODAL_PARAM, APP_UPGRADE_LEGACY_PARAM],
): void {
  const omit = new Set(omitKeys);
  source.forEach((value, key) => {
    if (omit.has(key)) return;
    if (!target.has(key)) {
      target.set(key, value);
    }
  });
}

export function buildUpgradeAuthEntryPath(preferSignup = true): string {
  const returnPath = buildAppUpgradeModalPath();
  return preferSignup
    ? routeHelpers.signupRedirect(returnPath)
    : routeHelpers.loginRedirect(returnPath);
}
