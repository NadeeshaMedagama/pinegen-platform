/**
 * Server-side configuration utility.
 * All URLs come from public/js/config.js via getConfig() (see app/utils/config.ts).
 *
 * Usage in API routes and server components
 */
import "@/lib/setServerConfig";
import type { NextRequest } from "next/server";

import getConfig from "@/app/utils/config";
import { clearServerConfigCache } from "@/lib/serverConfigFromFile";
import { getPublicSiteOrigin } from "@/lib/publicSiteUrl";

/**
 * Get App URL from public/js/config.js
 */
export function getAppUrl(): string {
  return getConfig().APP_URL || "";
}

/**
 * Base URL for authentication and redirect URLs.
 * Prefer current request origin so auth stays on the same environment
 * (localhost, qa, production). Fallback to configured public origin.
 */
export function getRedirectBaseUrl(request?: NextRequest): string {
  const fallbackBase = getPublicSiteOrigin();
  if (!request) {
    console.log("[configServer] getRedirectBaseUrl() =>", fallbackBase, {
      source: "fallback:no-request",
    });
    return fallbackBase;
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host") || "";
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const protocol = forwardedProto || request.nextUrl.protocol.replace(":", "");

  let base = fallbackBase;
  if (host) {
    try {
      let safeHost = host;
      if (safeHost.startsWith("0.0.0.0")) {
        safeHost = safeHost.replace("0.0.0.0", "localhost");
      }
      base = new URL(`${protocol}://${safeHost}`).origin;
    } catch {
      base = fallbackBase;
    }
  } else {
    base = request.nextUrl.origin || fallbackBase;
  }

  console.log("[configServer] getRedirectBaseUrl() =>", base);
  return base;
}

/**
 * Get Strapi URL from public/js/config.js
 */
export function getStrapiUrl(): string {
  return getConfig().STRAPI_URL || "";
}

/**
 * Clear the config cache (useful for testing or hot reloading)
 */
export function clearConfigCache(): void {
  clearServerConfigCache();
}
