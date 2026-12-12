import type { GeoRoutingResult } from "@/lib/geo/cloudflare-region";
import {
  appendGeoPreferenceCookies,
} from "@/lib/geo/cloudflare-region";
import { appendRegionCookieHeader } from "@/app/lib/regionUtils";
import type { RegionCode } from "@/config/regions";

/** Payload from `resolveGeoRouting` when action is `set_cookie`. */
export type GeoCookieSyncPayload = Extract<
  GeoRoutingResult,
  { action: "set_cookie" }
>;

export type GeoRouteRedirectResult = {
  response: Response | null;
  cookieSync: GeoCookieSyncPayload | null;
};

/**
 * Apply region + HttpOnly preference cookies to a pass-through response
 * (e.g. `set_cookie` from resolveGeoRouting on regional URLs or ?region= hits).
 */
export function applyGeoCookieSyncToResponse(
  response: { headers: { append(name: string, value: string): void } },
  sync: GeoCookieSyncPayload,
): void {
  appendRegionCookieHeader(response, sync.region);
  appendGeoPreferenceCookies(response, sync);
}

export function geoCookieSyncFromRoutingResult(
  result: GeoRoutingResult,
): GeoCookieSyncPayload | null {
  if (result.action !== "set_cookie") return null;
  return result;
}

export function regionFromCookieSync(
  sync: GeoCookieSyncPayload | null,
): RegionCode | null {
  return sync?.region ?? null;
}
