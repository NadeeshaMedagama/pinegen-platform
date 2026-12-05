import { ROUTES } from "@/lib/routes";

/**
 * Resolve the support page URL for the visitor's active region.
 * Regional support routes are archived; all regions use global `/support`.
 */
export function resolveSupportRoute(_pathname: string): string {
  return ROUTES.SUPPORT;
}
