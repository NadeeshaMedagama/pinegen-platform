import fs from "fs";
import path from "path";
import { LEARN_IN_DEPTH_SECTIONS } from "@/app/lib/LearnInDepth";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";
import { CMS_MARKETING_ROUTE_PATHS } from "@/lib/cms/marketing-routes.generated";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";
import { resolveMarketingAppDir } from "@/lib/cms/resolve-marketing-app-dir";
import { normalizePath } from "@/lib/urls/normalize";
import { isNextRedirectSourcePath } from "@/app/lib/sitemap/htmlSiteMapRedirectSources";

/**
 * Active GEO region prefixes that have live `app/<region>/` route folders.
 * Legacy language-locale folders (de/fr/hi/it/zh) are archived under
 * `archive/legacy-locale-pages/` and are NOT compiled as Next.js routes.
 */
export const SITE_MAP_LOCALE_CODES = [
  "us",
  "uk",
  "au",
  "sg",
  "ar",
] as const;

export type SiteMapLocale = (typeof SITE_MAP_LOCALE_CODES)[number];

const LOCALE_SET = new Set<string>(SITE_MAP_LOCALE_CODES);

const PAGE_NAMES = new Set(["page.tsx", "page.ts", "page.jsx", "page.mdx"]);

export type SiteMapDiscoveredRoute = {
  path: string;
};

function toPosix(rel: string): string {
  return rel.split(path.sep).join("/");
}

function collectPageDirs(appDir: string): string[] {
  const results: string[] = [];

  function walk(absDir: string): void {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const abs = path.join(absDir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "api") continue;
        if (entry.name.startsWith("_")) continue;
        if (entry.name.startsWith(".")) continue;
        walk(abs);
      } else if (PAGE_NAMES.has(entry.name)) {
        const rel = path.relative(appDir, absDir);
        results.push(rel === "" ? "" : toPosix(rel));
      }
    }
  }

  walk(appDir);
  return results;
}

/** Strip Next.js route group segments `(name)` from URL segments. */
function filterRouteGroupSegments(segments: string[]): string[] {
  return segments.filter((s) => !/^\([^)]+\)$/.test(s));
}

/**
 * Map a directory (relative to `app/`) that contains `page.*` to concrete URL paths.
 * Dynamic resource post routes are skipped; resource category URLs use RESOURCE_SECTIONS.
 */
function expandPageDirToUrls(relDir: string): string[] {
  const segments = filterRouteGroupSegments(
    relDir === "" ? [] : relDir.split("/").filter(Boolean),
  );
  const rel = segments.join("/");

  if (/(^|\/)resources\/\[slug\]\/\[postSlug\]$/.test(rel)) {
    return [];
  }

  if (rel === "resources/[slug]") {
    const urls = ["/resources"];
    for (const section of RESOURCE_SECTIONS) {
      urls.push(`/resources/${section.id}`);
    }
    return urls;
  }

  const localizedResourceSlug = new RegExp(
    `^(${SITE_MAP_LOCALE_CODES.join("|")})/resources/\\[slug\\]$`,
  );
  if (localizedResourceSlug.test(rel)) {
    const loc = segments[0]!;
    const urls = [`/${loc}/resources`];
    for (const section of RESOURCE_SECTIONS) {
      urls.push(`/${loc}/resources/${section.id}`);
    }
    return urls;
  }

  if (rel === "learn-in-depth/[slug]") {
    return LEARN_IN_DEPTH_SECTIONS.filter((s) => s.contentReady).map(
      (s) => `/learn-in-depth/${s.id}`,
    );
  }

  if (segments.some((s) => s.startsWith("[") && s.endsWith("]"))) {
    return [];
  }

  if (segments.length === 0) return ["/"];
  if (rel === "ar") return [GCC_ARABIC_LANDING_PATH];
  return ["/" + segments.join("/")];
}

function sortPaths(paths: string[]): string[] {
  return [...paths].sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    return a.localeCompare(b);
  });
}

/**
 * Paths users typically open intentionally (marketing, docs, account entry).
 * Excludes OAuth callbacks, payment funnel, email-only flows, and the logged-in app shell.
 */
const HTML_SITEMAP_EXCLUDED_EXACT = new Set([
  "/activate",
  "/app",
  "/email-unsubscribe",
  "/login",
  "/signup",
  "/register",
  "/paddle-checkout",
  "/payment-failed",
  "/payment-success",
  "/payment/success",
  "/payment-result",
  "/signup/success",
  "/signup/verified",
  "/sitemap",
  "/status",
  "/referrals/dashboard",
  "/earn-credit/dashboard",
  "/partner-program/dashboard",
  "/affiliates/dashboard",
  "/onboarding",
  "/onboarding/preview",
  "/earn-credits",
]);

export function isUserFacingHtmlSiteMapPath(p: string): boolean {
  const path = normalizePath(p);
  if (HTML_SITEMAP_EXCLUDED_EXACT.has(path)) return false;
  if (path === "/onboarding" || path.startsWith("/onboarding/")) return false;
  if (path.endsWith("/dashboard")) return false;
  if (path.startsWith("/cms-editor-space")) return false;
  if (/^\/(us|uk|au|sg|ar)\/refund$/.test(path)) return false;
  if (path.startsWith("/auth")) return false;
  if (path.startsWith("/payment")) return false;
  return true;
}

/** Paths excluded from CMS Meta & SEO editing (OAuth, payments, app shell). */
const CMS_SEO_EXCLUDED_EXACT = new Set([
  "/app",
  "/sitemap",
  "/status",
  "/onboarding",
  "/onboarding/preview",
  "/earn-credit/dashboard",
  "/partner-program/dashboard",
  "/affiliates/dashboard",
  "/referrals/dashboard",
  "/earn-credits",
]);

/**
 * Whether a marketing pathname can be edited in the CMS Meta & SEO tab.
 * Broader than the HTML sitemap list (includes regional sub-routes and account pages).
 */
export function isCmsSeoEditablePath(p: string): boolean {
  const path = normalizePath(p);
  if (CMS_SEO_EXCLUDED_EXACT.has(path)) return false;
  if (path === "/onboarding" || path.startsWith("/onboarding/")) return false;
  if (path.endsWith("/dashboard")) return false;
  if (path.startsWith("/cms-editor-space")) return false;
  if (path.startsWith("/auth")) return false;
  if (path.startsWith("/payment")) return false;
  if (/^\/app(\/|$)/.test(path)) return false;
  return true;
}

function discoverMarketingRoutesFromFilesystem(
  pathFilter: (p: string) => boolean,
): SiteMapDiscoveredRoute[] {
  const appDir = resolveMarketingAppDir();
  if (!appDir) {
    return [];
  }

  const dirs = collectPageDirs(appDir);
  const pathSet = new Set<string>();

  for (const dir of dirs) {
    for (const url of expandPageDirToUrls(dir)) {
      if (pathFilter(url) && !isNextRedirectSourcePath(url)) {
        pathSet.add(url);
      }
    }
  }

  return sortPaths(Array.from(pathSet)).map((pathStr) => ({
    path: normalizePath(pathStr),
  }));
}

function discoverMarketingRoutesFromManifest(
  pathFilter: (p: string) => boolean,
): SiteMapDiscoveredRoute[] {
  return sortPaths(CMS_MARKETING_ROUTE_PATHS.filter(pathFilter)).map(
    (pathStr) => ({
      path: normalizePath(pathStr),
    }),
  );
}

function discoverMarketingRoutesUncached(
  pathFilter: (p: string) => boolean,
): SiteMapDiscoveredRoute[] {
  const fromFs = discoverMarketingRoutesFromFilesystem(pathFilter);
  if (fromFs.length > 1) {
    return fromFs;
  }
  return discoverMarketingRoutesFromManifest(pathFilter);
}

/** Same route list as cached {@link discoverSiteMapRoutes} - safe for scripts and CMS seeds. */
export function discoverSiteMapRoutesUncached(): SiteMapDiscoveredRoute[] {
  return discoverMarketingRoutesUncached(isUserFacingHtmlSiteMapPath);
}

/** All marketing routes editable in the CMS Meta & SEO tab. */
export function discoverCmsSeoRoutesUncached(): SiteMapDiscoveredRoute[] {
  return discoverMarketingRoutesUncached(isCmsSeoEditablePath);
}

export function siteMapLocaleForPath(path: string): "en" | SiteMapLocale {
  if (normalizePath(path) === GCC_ARABIC_LANDING_PATH) return "ar";
  const first = path.split("/").filter(Boolean)[0];
  if (first && LOCALE_SET.has(first)) {
    return first as SiteMapLocale;
  }
  return "en";
}

export { LOCALE_SET as SITE_MAP_LOCALE_SET };
