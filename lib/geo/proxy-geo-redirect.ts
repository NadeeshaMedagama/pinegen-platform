import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  appendGeoPreferenceCookies,
  GEO_REDIRECT_CACHE_CONTROL,
  readCfCountry,
  regionalUnavailablePathFallback,
  resolveGeoRouting,
} from "@/lib/geo/cloudflare-region";
import {
  applyGeoCookieSyncToResponse,
  geoCookieSyncFromRoutingResult,
  type GeoCookieSyncPayload,
} from "@/lib/geo/apply-geo-cookie-sync";
import { appendRegionCookieHeader } from "@/app/lib/regionUtils";

export type GeoProxyRouteResult = {
  response: NextResponse | null;
  cookieSync: GeoCookieSyncPayload | null;
};

function isLocalhostHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname === "::1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    hostname.startsWith("172.")
  );
}

const CRAWLER_USER_AGENT_RE =
  /googlebot|adsbot-google|apis-google|mediapartners-google|google-inspectiontool|bingbot|msnbot|applebot|duckduckbot|baiduspider|yandexbot|slurp|facebot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|gptbot|oai-searchbot|chatgpt-user|claudebot|anthropic-ai|perplexitybot|ccbot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|pinegen-schema-check/i;

/** Search and AI crawlers must never be geo-redirected (spec: N13 / D13). */
export function isCrawlerUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return CRAWLER_USER_AGENT_RE.test(userAgent);
}

/** Origin-side geo redirect (fallback when Cloudflare Worker is not attached). */
export function tryGeoRegionRedirect(
  request: NextRequest,
): GeoProxyRouteResult {
  const hostname = request.nextUrl.hostname;
  const isLocalhost = isLocalhostHostname(hostname);
  const isDevelopment =
    process.env.NODE_ENV === "development" || !process.env.NODE_ENV;
  const isProduction = process.env.NODE_ENV === "production";
  const devCountryOverride = isProduction
    ? null
    : request.nextUrl.searchParams.get("cf_country");
  const hasDevCountry = !!devCountryOverride?.trim();

  const skipHosts = (process.env.GEO_SKIP_HOSTS || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  if (skipHosts.includes(hostname.toLowerCase())) {
    return { response: null, cookieSync: null };
  }

  // URL-only redirect for unknown regional paths (e.g. /uk/about-us -> /uk):
  // must run BEFORE the crawler bypass so Googlebot and browsers receive the exact same response.
  const unavailableRegionalPath = regionalUnavailablePathFallback(
    request.nextUrl.pathname,
  );
  if (unavailableRegionalPath) {
    const dest = new URL(unavailableRegionalPath.target, request.url);
    dest.search = request.nextUrl.search;
    const response = NextResponse.redirect(dest, { status: 302 });
    appendRegionCookieHeader(response, unavailableRegionalPath.region);
    response.headers.set(
      "X-PineGen-Geo-Region",
      unavailableRegionalPath.region,
    );
    response.headers.set("Cache-Control", GEO_REDIRECT_CACHE_CONTROL);
    response.headers.set("Pragma", "no-cache");
    return { response, cookieSync: null };
  }

  // Crawlers skip only visitor-country / cookie geo-redirects (spec: N13 / D13).
  if (isCrawlerUserAgent(request.headers.get("user-agent"))) {
    return { response: null, cookieSync: null };
  }

  const geoEnabled =
    process.env.GEO_REDIRECT_ENABLED !== "false" &&
    (!isDevelopment ||
      process.env.GEO_REDIRECT_ENABLED === "true" ||
      hasDevCountry);

  const cfCountry = readCfCountry(request.headers, devCountryOverride);

  const result = resolveGeoRouting({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    cookieHeader: request.headers.get("cookie") || "",
    cfCountry,
    devCountryOverride,
    hostname,
    geoEnabled: geoEnabled && (!isLocalhost || hasDevCountry),
  });

  if (result.action === "redirect") {
    const dest = new URL(result.url, request.url);
    const response = NextResponse.redirect(dest, { status: 302 });
    if (result.setCookie) {
      appendRegionCookieHeader(response, result.setCookie);
    }
    appendGeoPreferenceCookies(response, result);
    response.headers.set("X-PineGen-Geo-Region", result.setCookie ?? "");
    response.headers.set("Cache-Control", GEO_REDIRECT_CACHE_CONTROL);
    response.headers.set("Pragma", "no-cache");
    return { response, cookieSync: null };
  }

  const cookieSync = geoCookieSyncFromRoutingResult(result);
  if (cookieSync) {
    return { response: null, cookieSync };
  }

  return { response: null, cookieSync: null };
}

export function withGeoCookie(
  response: NextResponse,
  cookieSync: GeoCookieSyncPayload | null,
): NextResponse {
  if (cookieSync) {
    applyGeoCookieSyncToResponse(response, cookieSync);
  }
  return response;
}
