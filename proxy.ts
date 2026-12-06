import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parse } from "cookie";
import {
  canonicalPathForMirroredLocalePath,
  isMirroredLocalePath,
  buildAbsoluteUrl,
} from "@/lib/seo";
import { trailingSlashRedirectTarget } from "@/lib/urls/normalize";
import {
  CMS_PREVIEW_COOKIE,
  CMS_PREVIEW_OWNER_COOKIE,
} from "@/lib/cms/environment";
import { ROUTES } from "@/lib/routes";
import redirectsConfig from "./config/redirects.json";
import { buildLocaleGlobalRedirects } from "@/lib/redirects/locale-global-redirects.js";
import { expandRedirectSource } from "@/lib/redirects/expand-redirect-source.js";
import {
  tryGeoRegionRedirect,
  withGeoCookie,
} from "@/lib/geo/proxy-geo-redirect";
import { resolveCategoryIdForSlug } from "@/lib/proxy/blog-slug-cache";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";

export { tryGeoRegionRedirect } from "@/lib/geo/proxy-geo-redirect";

type OtherRedirect = {
  source: string;
  destination: string;
  statusCode?: number;
  permanent?: boolean;
};

type BlogRedirect = {
  oldSlug: string;
  newSlug: string;
  newCategory?: string;
};

function toSafePathSegment(value: string): string {
  return encodeURIComponent(
    String(value || "")
      .trim()
      .toLowerCase(),
  )
    .replace(/%2F/gi, "-")
    .replace(/%5C/gi, "-");
}

function lowercaseSegmentPreservingPercentEncoding(segment: string): string {
  return segment.replace(/%[0-9a-fA-F]{2}|[^%]+/g, (token) =>
    token.startsWith("%") ? token : token.toLowerCase(),
  );
}

function decodeAndSanitizeSlug(rawSlug: string): string {
  const decoded = (() => {
    try {
      return decodeURIComponent(rawSlug);
    } catch {
      return rawSlug;
    }
  })();
  return String(decoded || "")
    .trim()
    .toLowerCase()
    .replace(/\r\n/g, "")
    .replace(/\n/g, "")
    .replace(/\r/g, "");
}

type RuntimeExactRedirect = { destination: string; status: number };
type RuntimePrefixRedirect = {
  sourcePrefix: string;
  destinationPrefix: string;
  status: number;
  /** When true, only match paths under `sourcePrefix/` (not the prefix itself). */
  matchSubpathOnly?: boolean;
};

function getRedirectStatus(redirect: OtherRedirect): number {
  if (typeof redirect.statusCode === "number") return redirect.statusCode;
  return redirect.permanent === false ? 307 : 308;
}

function normalizeSourcePath(path: string): string {
  return trailingSlashRedirectTarget(path) ?? (path || "/");
}

function resolveFinalTarget(
  initialTarget: string,
  exactRedirects: Map<string, RuntimeExactRedirect>,
  prefixRedirects: readonly RuntimePrefixRedirect[],
  resourceSlugRedirects: Map<string, string>,
): string {
  let current = initialTarget;
  const visited = new Set<string>();

  for (let hop = 0; hop < 8; hop += 1) {
    const normalized = normalizeSourcePath(current);
    if (visited.has(normalized)) break;
    visited.add(normalized);

    const exact = exactRedirects.get(normalized);
    if (exact && normalizeSourcePath(exact.destination) !== normalized) {
      current = exact.destination;
      continue;
    }

    let matchedPrefix: string | null = null;
    for (const rule of prefixRedirects) {
      const matches =
        rule.matchSubpathOnly === true
          ? normalized.startsWith(`${rule.sourcePrefix}/`)
          : normalized === rule.sourcePrefix ||
            normalized.startsWith(`${rule.sourcePrefix}/`);
      if (!matches) continue;
      const candidate = `${rule.destinationPrefix}${normalized.slice(rule.sourcePrefix.length)}`;
      if (normalizeSourcePath(candidate) !== normalized) {
        matchedPrefix = candidate;
        break;
      }
    }
    if (matchedPrefix) {
      current = matchedPrefix;
      continue;
    }

    const resMatch = normalized.match(/^\/resources\/([^\/]+)\/([^\/]+)$/);
    if (resMatch) {
      const key = `${toSafePathSegment(resMatch[1])}::${toSafePathSegment(resMatch[2])}`;
      const mapped = resourceSlugRedirects.get(key);
      if (mapped && normalizeSourcePath(mapped) !== normalized) {
        current = mapped;
        continue;
      }
    }

    break;
  }

  return normalizeSourcePath(current);
}

function buildRuntimeRedirects() {
  const exactRedirects = new Map<string, RuntimeExactRedirect>();
  const prefixRedirects: RuntimePrefixRedirect[] = [];
  const resourceSlugRedirects = new Map<string, string>();
  const legacyBareSlugRedirects = new Map<string, { newCategory: string; newSlug: string }[]>();

  // Grouped retired-locale rules (`/:locale(de|hi|it|zh)/contact-us`) are expanded back into one
  // entry per locale, so these runtime maps are exactly what they were before the rules were grouped.
  const otherRedirects = (
    Array.isArray((redirectsConfig as any).otherRedirects)
      ? ((redirectsConfig as any).otherRedirects as OtherRedirect[])
      : []
  ).flatMap((redirect) =>
    expandRedirectSource(String(redirect?.source || "")).map((source) => ({
      ...redirect,
      source,
    })),
  );

  for (const redirect of otherRedirects) {
    const source = String(redirect.source || "");
    const destination = String(redirect.destination || "");
    if (!source || !destination) continue;

    const status = getRedirectStatus(redirect);
    if (source.endsWith("/:path+") && destination.endsWith("/:path+")) {
      prefixRedirects.push({
        sourcePrefix: source.slice(0, -7),
        destinationPrefix: destination.slice(0, -7),
        status,
        matchSubpathOnly: true,
      });
      continue;
    }
    if (source.endsWith("/:path*") && destination.endsWith("/:path*")) {
      prefixRedirects.push({
        sourcePrefix: source.slice(0, -7),
        destinationPrefix: destination.slice(0, -7),
        status,
      });
      continue;
    }

    const normalizedSource = normalizeSourcePath(source);
    const normalizedDestination = normalizeSourcePath(destination);
    if (normalizedSource === normalizedDestination) {
      continue;
    }
    exactRedirects.set(normalizedSource, { destination, status });

    // Also index 2-segment /resources/{section}/{oldSlug} -> /resources/{destCat}/{destSlug}
    // so /blog/{oldSlug} and /resources/{oldSlug} jump directly to the final canonical URL in
    // one 301 hop with zero Strapi lookup (even after old post records are unpublished).
    const srcResMatch = normalizedSource.match(/^\/resources\/([^\/]+)\/([^\/]+)$/);
    const dstResMatch = normalizedDestination.match(/^\/resources\/([^\/]+)\/([^\/]+)$/);
    if (
      srcResMatch &&
      dstResMatch &&
      RESOURCE_SECTIONS.some((s) => s.id === srcResMatch[1].toLowerCase()) &&
      RESOURCE_SECTIONS.some((s) => s.id === dstResMatch[1].toLowerCase())
    ) {
      const safeOldSlug = toSafePathSegment(srcResMatch[2]);
      const destCat = dstResMatch[1].toLowerCase();
      const destSlug = dstResMatch[2].toLowerCase();
      if (safeOldSlug !== toSafePathSegment(destSlug) || srcResMatch[1].toLowerCase() !== destCat) {
        if (!legacyBareSlugRedirects.has(safeOldSlug)) {
          legacyBareSlugRedirects.set(safeOldSlug, []);
        }
        const list = legacyBareSlugRedirects.get(safeOldSlug)!;
        if (!list.some((m) => m.newCategory === destCat && m.newSlug === destSlug)) {
          list.push({ newCategory: destCat, newSlug: destSlug });
        }
      }
    }
  }

  for (const redirect of buildLocaleGlobalRedirects()) {
    const source = redirect.source;
    const destination = redirect.destination;
    const status = redirect.statusCode;
    if (source.endsWith("/:path*") && destination.endsWith("/:path*")) {
      prefixRedirects.push({
        sourcePrefix: source.slice(0, -7),
        destinationPrefix: destination.slice(0, -7),
        status,
      });
      continue;
    }
    const normalizedSource = normalizeSourcePath(source);
    const normalizedDestination = normalizeSourcePath(destination);
    if (normalizedSource === normalizedDestination) {
      continue;
    }
    exactRedirects.set(normalizedSource, { destination, status });
  }

  const blogRedirects = Array.isArray((redirectsConfig as any).blogRedirects)
    ? ((redirectsConfig as any).blogRedirects as BlogRedirect[])
    : [];
  for (const redirect of blogRedirects) {
    const oldSlug = String(redirect.oldSlug || "");
    const newSlug = String(redirect.newSlug || "");
    const newCategory = String(redirect.newCategory || "");
    if (!oldSlug || !newSlug || !newCategory) continue;

    const oldKey = `${toSafePathSegment(newCategory)}::${toSafePathSegment(oldSlug)}`;
    
    // Track bare slug mappings to correctly handle legacy redirects with locale prefixes
    const safeOldSlug = toSafePathSegment(oldSlug);
    if (!legacyBareSlugRedirects.has(safeOldSlug)) {
      legacyBareSlugRedirects.set(safeOldSlug, []);
    }
    const matches = legacyBareSlugRedirects.get(safeOldSlug)!;
    const isDuplicate = matches.some(m => m.newCategory === newCategory && m.newSlug === newSlug);
    if (!isDuplicate) {
      if (matches.length > 0) {
        console.warn(`[Proxy] Collision detected for bare slug ${oldSlug}. Multiple distinct redirects found.`);
      }
      matches.push({ newCategory, newSlug });
    }

    const destination = `/resources/${toSafePathSegment(newCategory)}/${toSafePathSegment(newSlug)}`;
    const source = `/resources/${toSafePathSegment(newCategory)}/${toSafePathSegment(oldSlug)}`;
    if (source !== destination) {
      resourceSlugRedirects.set(oldKey, destination);
      const bareResourcePath = `/resources/${toSafePathSegment(oldSlug)}`;
      if (bareResourcePath !== destination) {
        exactRedirects.set(normalizeSourcePath(bareResourcePath), {
          destination,
          status: 301,
        });
      }
    }
  }

  // Collapse any multi-hop chains in exactRedirects and resourceSlugRedirects at startup so every
  // redirect reaches its final 200 destination in a single hop.
  for (const [src, entry] of exactRedirects.entries()) {
    const finalDest = resolveFinalTarget(
      entry.destination,
      exactRedirects,
      prefixRedirects,
      resourceSlugRedirects,
    );
    if (finalDest !== src && finalDest !== entry.destination) {
      exactRedirects.set(src, { destination: finalDest, status: entry.status });
    }
  }
  for (const [key, dest] of resourceSlugRedirects.entries()) {
    const finalDest = resolveFinalTarget(
      dest,
      exactRedirects,
      prefixRedirects,
      resourceSlugRedirects,
    );
    if (finalDest !== dest) {
      resourceSlugRedirects.set(key, finalDest);
    }
  }

  return { exactRedirects, prefixRedirects, resourceSlugRedirects, legacyBareSlugRedirects };
}

const RUNTIME_REDIRECTS = buildRuntimeRedirects();

/**
 * Origins allowed to make credentialed cross-origin requests to API routes.
 * Extend via CORS_ALLOWED_ORIGINS env var (comma-separated).
 */
function buildCorsAllowedOrigins(): Set<string> {
  const origins = new Set([
    "https://www.pinegen.ai",
    "https://qa.pinegen.ai",
    "https://pinegen.ai",
  ]);
  const extra = process.env.CORS_ALLOWED_ORIGINS ?? "";
  for (const o of extra
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)) {
    origins.add(o);
  }
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return origins;
}

const CORS_ALLOWED_ORIGINS = buildCorsAllowedOrigins();

/** CORS for API routes: only reflect Origin when it is on the explicit allowlist. */
function applyApiCorsHeaders(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const origin = request.headers.get("origin");
  if (origin && CORS_ALLOWED_ORIGINS.has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.append("Vary", "Origin");
  } else if (origin) {
    response.headers.append("Vary", "Origin");
  }
  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS",
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Cookie, x-admin-key",
  );

  response.headers.set("Access-Control-Max-Age", "600");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  return response;
}

/** Legacy / removed URLs: send users home. */
function redirectRootNoIndex(request: NextRequest): NextResponse {
  const url = new URL("/", request.url);
  url.search = request.nextUrl.search;
  return NextResponse.redirect(url.toString(), { status: 301 });
}

/**
 * Paths that should hard-redirect to /.
 * Legacy language-locale sub-paths (de/fr/hi/it/zh) that aren't covered by
 * the wildcard 301s in config/redirects.json are included here as a safety net.
 */
const LEGACY_HOME_REDIRECT_PATHS: readonly string[] = [
  "/pricing/our-story",
  "/admin",
  // Active geo regions - specific dead-ends
  "/ar/status",
  "/ar/indicator-screener",
  // Legacy language locales - status/screener pages never had content
  "/de/status",
  "/de/indicator-screener",
  "/fr/status",
  "/hi/status",
  "/zh/status",
  "/zh/indicator-screener",
  "/it/status",
  "/it/indicator-screener",
];

function applyMirroredUsSeoHeaders(
  response: NextResponse,
  request: NextRequest,
  path: string,
): NextResponse {
  if (!isMirroredLocalePath(path)) return response;
  const canonicalPath = canonicalPathForMirroredLocalePath(path);
  const canonicalUrl = buildAbsoluteUrl(canonicalPath, {
    origin: new URL(request.url).origin,
  });

  response.headers.set("X-Robots-Tag", "noindex, follow");
  response.headers.set("Link", `<${canonicalUrl}>; rel="canonical"`);
  return response;
}

/** CMS editor iframe uses `?cms_preview=1`; mirror the owner token for server-side verification. */
function applyCmsPreviewCookie(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  if (request.nextUrl.searchParams.get("cms_preview") !== "1") return response;
  const previewToken = request.nextUrl.searchParams.get("cms_preview_token");
  if (!previewToken) return response;
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(CMS_PREVIEW_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 6,
  });
  response.cookies.set(CMS_PREVIEW_OWNER_COOKIE, previewToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 6,
  });
  return response;
}

export async function proxy(request: NextRequest) {
  // Force HTTPS redirect (301) - must be first
  // Skip redirect for localhost (development) - allow HTTP on localhost
  const hostname = request.nextUrl.hostname;
  const isLocalhost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    hostname.startsWith("172.");

  // Only redirect HTTP to HTTPS in production (not on localhost)
  // Also check if we're in development mode (default to true if not set)
  const isDevelopment =
    process.env.NODE_ENV === "development" || !process.env.NODE_ENV;

  // Skip HTTPS redirect for localhost OR development mode
  if (!isLocalhost && !isDevelopment) {
    // Check both direct protocol and X-Forwarded-Proto header (for proxies like Vercel, Cloudflare)
    const protocol =
      request.headers.get("x-forwarded-proto") || request.nextUrl.protocol;
    if (protocol === "http") {
      const url = request.nextUrl.clone();
      url.protocol = "https:";
      return NextResponse.redirect(url, { status: 301 });
    }
  }

  // Get the path
  const path = request.nextUrl.pathname;

  // CMS APIs live only on cms.* - marketing app returns 404 (UI uses app/not-found via page route).
  if (
    path === "/api/cms-editor-space" ||
    path.startsWith("/api/cms-editor-space/")
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const normalizedPath =
    path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;

  // Normalize consecutive slashes (//) and encoded slashes (%2F) to prevent duplicate content
  if (path.includes("//") || request.url.includes("%2F") || request.url.includes("%2f")) {
    let cleanPath = path.replace(/\/+/g, "/").replace(/%2f/gi, "/").replace(/\/+/g, "/");
    if (cleanPath.length > 1 && cleanPath.endsWith("/")) {
      cleanPath = cleanPath.slice(0, -1);
    }
    const canonicalUrl = new URL(cleanPath, request.url);
    canonicalUrl.search = request.nextUrl.search;
    if (canonicalUrl.toString() !== request.url) {
      return NextResponse.redirect(canonicalUrl.toString(), { status: 301 });
    }
  }

  // Runtime redirects from redirects.json (exact, wildcard, and category slug migrations).
  // Checked before generic trailing-slash stripping to prevent 2-hop redirect chains on trailing-slash URLs.
  const exactRedirect = RUNTIME_REDIRECTS.exactRedirects.get(normalizedPath);
  if (exactRedirect) {
    const url = new URL(exactRedirect.destination, request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url.toString(), {
      status: exactRedirect.status,
    });
  }

  // Enforce canonical URLs by stripping trailing slashes (except for root `/`).
  // With `skipTrailingSlashRedirect: true` in next.config.js, we handle this manually.
  // We use 301 (Permanent Redirect) instead of Next.js's default 308 for SEO best practices.
  if (path !== "/" && path.endsWith("/")) {
    const cleanPath = path.replace(/\/+$/, "");
    const canonicalUrl = new URL(cleanPath, request.url);
    // Ensure all query parameters (e.g., UTM tags, pagination) are safely preserved
    canonicalUrl.search = request.nextUrl.search;
    return NextResponse.redirect(canonicalUrl.toString(), { status: 301 });
  }

  // Legacy blog redirects (runtime, no redirects table):
  // /blog/{slug} -> /resources/{category}/{slug} (301) where category is resolved via Strapi.
  // Also supports locale-prefixed routes like /ar/blog/{slug}.
  //
  // NOTE: This is intentionally early, before route resolution.
  // Active geo regions only; legacy language locales (de/fr/hi/it/zh) are archived.
  const localeMatch = path.match(/^\/(us|uk|au|sg|ar)(\/.*)?$/);
  const localePrefix = localeMatch ? `/${localeMatch[1]}` : "";
  const pathWithoutLocale = localeMatch ? localeMatch[2] || "/" : path;

  const blogSlugMatch = pathWithoutLocale.match(/^\/blog\/([^\/?#]+)\/?$/);
  if (blogSlugMatch) {
    const rawSlug = blogSlugMatch[1];
    const slug = decodeAndSanitizeSlug(rawSlug);

    if (slug) {
      const hasFileExtension = /\.[a-z0-9]+$/i.test(slug);
      let destination: string | null = null;

      if (!hasFileExtension) {
        const legacyMatches = RUNTIME_REDIRECTS.legacyBareSlugRedirects.get(toSafePathSegment(slug));
        if (legacyMatches && legacyMatches.length === 1) {
          const legacyMatch = legacyMatches[0];
          destination = `${localePrefix}/resources/${toSafePathSegment(legacyMatch.newCategory)}/${toSafePathSegment(legacyMatch.newSlug)}`;
        } else {
          let categoryId: string | null = null;
          let lookupTimeout: ReturnType<typeof setTimeout> | undefined;
          try {
            categoryId = await Promise.race([
              resolveCategoryIdForSlug(slug),
              new Promise<null>((_, reject) => {
                lookupTimeout = setTimeout(() => reject(new Error("TIMEOUT")), 1500);
              })
            ]);
          } catch (e) {
            if (e instanceof Error && e.message === "TIMEOUT") {
              console.warn(`[Proxy] Strapi category lookup timed out for blog slug: ${slug}`);
            } else {
              console.warn(`[Proxy] Strapi category lookup failed for blog slug: ${slug}`, e);
            }
          } finally {
            if (lookupTimeout) clearTimeout(lookupTimeout);
          }

          if (categoryId) {
            destination = `${localePrefix}/resources/${toSafePathSegment(categoryId)}/${toSafePathSegment(slug)}`;
          } else if (legacyMatches && legacyMatches.length > 1) {
            const legacyMatch = legacyMatches[0];
            destination = `${localePrefix}/resources/${toSafePathSegment(legacyMatch.newCategory)}/${toSafePathSegment(legacyMatch.newSlug)}`;
          }
        }
      }

      if (!destination) {
        destination = `${localePrefix}/resources/${toSafePathSegment(slug)}`;
      }

      const finalDestination = resolveFinalTarget(
        destination,
        RUNTIME_REDIRECTS.exactRedirects,
        RUNTIME_REDIRECTS.prefixRedirects,
        RUNTIME_REDIRECTS.resourceSlugRedirects,
      );
      const url = new URL(finalDestination, request.url);
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url.toString(), { status: 301 });
    }
  }

  // Bare resource slug canonicalization:
  // Redirect /resources/{slug} -> /resources/{category}/{slug}
  const bareResourceSlugMatch = pathWithoutLocale.match(/^\/resources\/([^\/?#]+)\/?$/);
  if (bareResourceSlugMatch) {
    const rawSlug = bareResourceSlugMatch[1];
    const slug = decodeAndSanitizeSlug(rawSlug);

    if (slug) {
      const isKnownCategory = RESOURCE_SECTIONS.some((s) => s.id === slug);

      if (!isKnownCategory) {
        const hasFileExtension = /\.[a-z0-9]+$/i.test(slug);
        if (!hasFileExtension) {
          const legacyMatches = RUNTIME_REDIRECTS.legacyBareSlugRedirects.get(toSafePathSegment(slug));
          if (legacyMatches && legacyMatches.length === 1) {
            const legacyMatch = legacyMatches[0];
            const destination = resolveFinalTarget(
              `${localePrefix}/resources/${toSafePathSegment(legacyMatch.newCategory)}/${toSafePathSegment(legacyMatch.newSlug)}`,
              RUNTIME_REDIRECTS.exactRedirects,
              RUNTIME_REDIRECTS.prefixRedirects,
              RUNTIME_REDIRECTS.resourceSlugRedirects,
            );
            const url = new URL(destination, request.url);
            url.search = request.nextUrl.search;
            return NextResponse.redirect(url.toString(), { status: 301 });
          }

          let categoryId: string | null = null;
          let lookupTimeout: ReturnType<typeof setTimeout> | undefined;
          try {
            categoryId = await Promise.race([
              resolveCategoryIdForSlug(slug),
              new Promise<null>((_, reject) => {
                lookupTimeout = setTimeout(() => reject(new Error("TIMEOUT")), 1500);
              })
            ]);
          } catch (e) {
            if (e instanceof Error && e.message === "TIMEOUT") {
              console.warn(`[Proxy] Strapi category lookup timed out for bare slug: ${slug}`);
            } else {
              console.warn(`[Proxy] Strapi category lookup failed for bare slug: ${slug}`, e);
            }
          } finally {
            if (lookupTimeout) clearTimeout(lookupTimeout);
          }

          if (categoryId) {
            const destination = resolveFinalTarget(
              `${localePrefix}/resources/${toSafePathSegment(categoryId)}/${toSafePathSegment(slug)}`,
              RUNTIME_REDIRECTS.exactRedirects,
              RUNTIME_REDIRECTS.prefixRedirects,
              RUNTIME_REDIRECTS.resourceSlugRedirects,
            );
            const url = new URL(destination, request.url);
            url.search = request.nextUrl.search;
            return NextResponse.redirect(url.toString(), { status: 301 });
          } else if (legacyMatches && legacyMatches.length > 1) {
            const legacyMatch = legacyMatches[0];
            const destination = resolveFinalTarget(
              `${localePrefix}/resources/${toSafePathSegment(legacyMatch.newCategory)}/${toSafePathSegment(legacyMatch.newSlug)}`,
              RUNTIME_REDIRECTS.exactRedirects,
              RUNTIME_REDIRECTS.prefixRedirects,
              RUNTIME_REDIRECTS.resourceSlugRedirects,
            );
            const url = new URL(destination, request.url);
            url.search = request.nextUrl.search;
            return NextResponse.redirect(url.toString(), { status: 301 });
          }
        }
      }
    }
  }

  for (const rule of RUNTIME_REDIRECTS.prefixRedirects) {
    const matchesPrefix =
      rule.matchSubpathOnly === true
        ? normalizedPath.startsWith(`${rule.sourcePrefix}/`)
        : normalizedPath === rule.sourcePrefix ||
          normalizedPath.startsWith(`${rule.sourcePrefix}/`);
    if (!matchesPrefix) continue;

    const suffix = normalizedPath.slice(rule.sourcePrefix.length);
    const destination = resolveFinalTarget(
      `${rule.destinationPrefix}${suffix}`,
      RUNTIME_REDIRECTS.exactRedirects,
      RUNTIME_REDIRECTS.prefixRedirects,
      RUNTIME_REDIRECTS.resourceSlugRedirects,
    );
    const url = new URL(destination, request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url.toString(), { status: rule.status });
  }

  const resourcePathMatch = normalizedPath.match(
    /^\/resources\/([^\/]+)\/([^\/]+)$/,
  );
  if (resourcePathMatch) {
    const rawCategory = resourcePathMatch[1];
    const rawSlug = resourcePathMatch[2];
    const categoryKey = toSafePathSegment(rawCategory);
    const slugKey = toSafePathSegment(rawSlug);
    const runtimeKey = `${categoryKey}::${slugKey}`;
    const destination = RUNTIME_REDIRECTS.resourceSlugRedirects.get(runtimeKey);
    if (destination) {
      const url = new URL(destination, request.url);
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url.toString(), { status: 301 });
    }

    // Network-free lowercase canonicalization for 2-segment /resources/{section}/{slug} paths:
    // leaves %XX percent-encoding untouched and performs zero Strapi calls (every canonical
    // sitemap URL is already lowercase). Wrong-section redirects return HTTP 308 from [postSlug]/page.tsx (D12).
    const decodedCategory = decodeAndSanitizeSlug(rawCategory);
    const isKnownSection = RESOURCE_SECTIONS.some(
      (s) => s.id === decodedCategory,
    );
    if (isKnownSection) {
      const lowerCategory = lowercaseSegmentPreservingPercentEncoding(rawCategory);
      const lowerSlug = lowercaseSegmentPreservingPercentEncoding(rawSlug);
      const lowerPath = `/resources/${lowerCategory}/${lowerSlug}`;
      if (lowerPath !== normalizedPath) {
        const url = new URL(lowerPath, request.url);
        url.search = request.nextUrl.search;
        return NextResponse.redirect(url.toString(), { status: 301 });
      }
    }
  }

  if (LEGACY_HOME_REDIRECT_PATHS.includes(normalizedPath)) {
    return redirectRootNoIndex(request);
  }

  const geoRoute = tryGeoRegionRedirect(request);
  if (geoRoute.response) {
    return geoRoute.response;
  }
  const geoCookieSync = geoRoute.cookieSync;

  // Trial routes: /trial and /trial/
  // If user is logged in, redirect to /app; otherwise redirect to /login
  const isTrialRoute = path === "/trial" || path === "/trial/";
  if (isTrialRoute) {
    const cookieHeader = request.headers.get("cookie") || "";
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;
    if (token && token.trim() !== "" && token !== "undefined") {
      const appUrl = new URL("/app", request.url);
      appUrl.search = request.nextUrl.search;
      const response = NextResponse.redirect(appUrl);
      response.headers.set(
        "Cache-Control",
        "no-cache, no-store, must-revalidate",
      );
      response.headers.set("Pragma", "no-cache");
      response.headers.set("Expires", "0");
      return response;
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.search = request.nextUrl.search;
    const response = NextResponse.redirect(loginUrl);
    response.headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate",
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
    return response;
  }

  // 301 redirect /register to landing page (must run before route resolution)
  if (path === "/register" || path === "/register/") {
    const landingUrl = new URL("/", request.url);
    return NextResponse.redirect(landingUrl, { status: 301 });
  }

  // Referral shared links use /?ref= - go straight to signup
  if (
    normalizedPath === "/" &&
    request.nextUrl.searchParams.get("ref")?.trim()
  ) {
    const signupUrl = new URL(ROUTES.SIGNUP, request.url);
    signupUrl.search = request.nextUrl.search;
    return NextResponse.redirect(signupUrl, { status: 302 });
  }

  // Legacy referral dashboard URL
  if (normalizedPath === "/referrals-dashboard") {
    const dashboardUrl = new URL(ROUTES.REFERRAL_DASHBOARD, request.url);
    dashboardUrl.search = request.nextUrl.search;
    return NextResponse.redirect(dashboardUrl.toString(), { status: 301 });
  }

  // 301 redirect /our-story to /about-us (must run before route resolution)
  if (path === "/our-story" || path === "/our-story/") {
    const aboutUrl = new URL("/about-us", request.url);
    return NextResponse.redirect(aboutUrl, { status: 301 });
  }

  // If user landed on /login?verifyToken=... (wrong link from some emails), redirect to proper verify URL for auto-login
  if (path === "/login") {
    const verifyToken = request.nextUrl.searchParams.get("verifyToken");
    if (verifyToken) {
      const verifyUrl = new URL("/api/auth/verify", request.url);
      verifyUrl.searchParams.set("token", verifyToken);
      return NextResponse.redirect(verifyUrl);
    }
  }

  // Public auth routes that don't require authentication
  const publicAuthRoutes = [
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/forgot-password",
    "/api/auth/verify",
    "/api/auth/verify-complete",
    "/api/auth/verify-otp",
    "/api/auth/reset-password",
    "/api/auth/refresh",
  ];

  // Add CORS headers and basic security checks for API routes.
  // Origin reflection is restricted to CORS_ALLOWED_ORIGINS (see buildCorsAllowedOrigins).
  // To allow additional origins (e.g. preview deployments, mobile web), set the
  // CORS_ALLOWED_ORIGINS env var to a comma-separated list of fully-qualified origins.
  if (path.startsWith("/api/")) {
    // API route logging will be handled in route handlers using logApiResponse
    // Handle OPTIONS preflight requests
    if (request.method === "OPTIONS") {
      const preflight = new NextResponse(null, { status: 200 });
      return applyApiCorsHeaders(request, preflight);
    }

    // Public auth routes should always be allowed without auth checks
    if (publicAuthRoutes.includes(path)) {
      return applyApiCorsHeaders(request, NextResponse.next());
    }

    // Basic security: Check Content-Type for POST/PUT/PATCH requests
    if (["POST", "PUT", "PATCH"].includes(request.method)) {
      const contentType = request.headers.get("content-type") || "";
      // Allow application/json and multipart/form-data (for file uploads)
      if (
        !contentType.includes("application/json") &&
        !contentType.includes("multipart/form-data") &&
        !contentType.includes("application/x-www-form-urlencoded")
      ) {
        // Some routes might not send content-type, so we'll be lenient
        // The actual validation will happen in the route handlers
      }
    }

    return applyApiCorsHeaders(request, NextResponse.next());
  }

  // Only protect /app/* routes and the referral dashboard
  const isProtectedAppRoute =
    path.startsWith("/app") ||
    path === ROUTES.REFERRAL_DASHBOARD ||
    path === `${ROUTES.REFERRAL_DASHBOARD}/`;

  // Legacy /app/referrals redirects to ROUTES.REFERRAL_DASHBOARD
  if (path.replace(/\/$/, "") === "/app/referrals") {
    return NextResponse.redirect(new URL(ROUTES.REFERRAL_DASHBOARD, request.url));
  }

  if (!isProtectedAppRoute) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", path);
    let response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
    response = withGeoCookie(response, geoCookieSync);
    response = applyCmsPreviewCookie(request, response);
    response = applyMirroredUsSeoHeaders(response, request, path);
    return response;
  }

  // Check for auth_token cookie
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;

  // Auth check; full logging is handled in API routes via serverLogger

  // If no token is present, redirect to login with returnUrl so user lands on /app after re-login
  if (!token || token.trim() === "" || token === "undefined") {
    const loginUrl = new URL("/login", request.url);
    const returnPath =
      request.nextUrl.search && request.nextUrl.search.length > 1
        ? `${path}${request.nextUrl.search}`
        : path;
    loginUrl.searchParams.set("returnUrl", returnPath);
    const response = NextResponse.redirect(loginUrl);
    // Add cache control headers to prevent caching
    response.headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate",
    );
    response.headers.set("Pragma", "no-cache");
    response.headers.set("Expires", "0");
    return response;
  }

  // Allow access to protected route with cache prevention
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", path);
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

// Configure proxy to run on all routes (for HTTPS redirect) and specific routes (for auth)
export const config = {
  matcher: [
    /*
     * Match all request paths except static assets (includes /api/* for CORS).
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot)$).*)",
  ],
};
