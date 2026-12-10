import type { NextRequest } from "next/server";

/**
 * Require same-origin POST for cookie-mutating geo preference API.
 * Browsers send `Origin` on cross-site POST; same-origin fetches include matching Origin.
 */
export function isSameOriginGeoPreferenceRequest(
  request: NextRequest,
): boolean {
  const host = request.headers.get("host")?.trim().toLowerCase();
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  // Non-browser clients (curl) - allowed in development only.
  return process.env.NODE_ENV !== "production";
}
