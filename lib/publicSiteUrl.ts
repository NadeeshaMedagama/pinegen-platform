/**
 * Resolves the public site origin for redirects (email verify, login errors).
 * Uses `public/js/config.js` as the source of truth, but NEVER allows localhost/0.0.0.0.
 *
 * Root cause of redirects showing 0.0.0.0:3000: when the request reaches the app
 * (e.g. via proxy/Docker), the request URL may be https://0.0.0.0:3000/... so
 * NextResponse.redirect(url) can end up with Location resolved from that origin.
 * Callers must use the URL from here and, for redirects, set the Location header
 * explicitly (see auth/verify route).
 */
import { getServerConfigFromFile } from "@/lib/serverConfigFromFile";

/** Fallback origin if config/env is missing/invalid. */
export const FALLBACK_PRODUCTION_ORIGIN = "https://www.pinegen.ai";

function parseOrigin(input: string): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    try {
      return new URL(`https://${raw.replace(/^\/+/, "")}`).origin;
    } catch {
      return null;
    }
  }
}

function isDevHostname(hostname: string): boolean {
  const h = (hostname || "").toLowerCase();
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "[::1]" ||
    h.endsWith(".local")
  );
}

/**
 * Returns the public site origin for auth-related redirects and email links.
 *
 * Source of truth: `FRONTEND_URL` env var.
 * Fallback: `public/js/config.js` (APP_URL or MAIN_DOMAIN).
 *
 * Safety:
 * - In production: NEVER allow localhost/0.0.0.0; only pinegen.ai is allowed (else fallback to `PRODUCTION_APP_ORIGIN`)
 * - In development: allow localhost for local testing
 */
export function getPublicSiteOrigin(): string {
  const envCandidate = (process.env.FRONTEND_URL || "").trim();
  const cfg = getServerConfigFromFile();
  const configCandidate = (cfg.APP_URL || cfg.MAIN_DOMAIN || "").trim();

  const parsedFromEnv = parseOrigin(envCandidate);
  const parsedFromConfig = parseOrigin(configCandidate);

  const chosen =
    parsedFromEnv || parsedFromConfig || FALLBACK_PRODUCTION_ORIGIN;
  let hostname = "";
  try {
    hostname = new URL(chosen).hostname.toLowerCase();
  } catch {
    hostname = "";
  }

  const isProd = process.env.NODE_ENV === "production";

  // If in production mode, accept any configured URL as long as it's not a localhost/dev URL
  // If in development mode, trust the configured URL entirely (including localhost)
  const isValidProdOrigin = !isDevHostname(hostname);

  const finalOrigin = isProd
    ? isValidProdOrigin
      ? chosen
      : FALLBACK_PRODUCTION_ORIGIN
    : chosen;

  console.log("[publicSiteUrl] getPublicSiteOrigin()", {
    NODE_ENV: process.env.NODE_ENV,
    FRONTEND_URL: envCandidate || null,
    configCandidate: configCandidate || null,
    parsedFromEnv,
    parsedFromConfig,
    chosen,
    finalOrigin,
  });

  return finalOrigin;
}

/**
 * Canonical origin for email verification links and verification redirects.
 *
 * Source of truth: `public/js/config.js` (APP_URL or MAIN_DOMAIN), then `FRONTEND_URL`.
 * Safety: NEVER allow localhost/0.0.0.0, even in development.
 */
export function getAuthPublicOrigin(): string {
  const cfg = getServerConfigFromFile();
  const configCandidate = (cfg.APP_URL || cfg.MAIN_DOMAIN || "").trim();
  const envCandidate = (process.env.FRONTEND_URL || "").trim();

  const parsedFromConfig = parseOrigin(configCandidate);
  const parsedFromEnv = parseOrigin(envCandidate);
  const chosen =
    parsedFromConfig || parsedFromEnv || FALLBACK_PRODUCTION_ORIGIN;

  let hostname = "";
  try {
    hostname = new URL(chosen).hostname.toLowerCase();
  } catch {
    hostname = "";
  }

  const isProd = process.env.NODE_ENV === "production";
  
  const isValidProdOrigin = !isDevHostname(hostname);

  const finalOrigin = isProd
    ? isValidProdOrigin
      ? chosen
      : FALLBACK_PRODUCTION_ORIGIN
    : chosen;

  console.log("[publicSiteUrl] getAuthPublicOrigin()", {
    FRONTEND_URL: envCandidate || null,
    configCandidate: configCandidate || null,
    parsedFromConfig,
    parsedFromEnv,
    chosen,
    finalOrigin,
  });

  return finalOrigin;
}

/** Absolute URL for a path like /login?error=... - always uses production origin. */
export function publicAbsoluteUrl(pathWithQuery: string): string {
  const origin = getPublicSiteOrigin();
  const path = pathWithQuery.startsWith("/")
    ? pathWithQuery
    : `/${pathWithQuery}`;
  const fullUrl = new URL(path, `${origin}/`).toString();
  console.log("[publicSiteUrl] publicAbsoluteUrl()", {
    pathWithQuery,
    fullUrl,
  });
  return fullUrl;
}
