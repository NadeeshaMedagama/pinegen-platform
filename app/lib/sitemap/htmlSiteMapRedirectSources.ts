import fs from "fs";
import path from "path";

/** Same locale folders as `discoverAppRoutes` / `next.config` redirects. */
const LOCALE_PREFIXES = ["ar", "de", "fr", "hi", "it", "zh"] as const;

type RedirectMatcher = (pathname: string) => boolean;

import { normalizePath } from "@/lib/urls/normalize";
import { expandRedirectSource } from "@/lib/redirects/expand-redirect-source.js";

function normalizePathname(p: string): string {
  return normalizePath(p);
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * Build a matcher for a Next.js `redirects` `source` string (from `config/redirects.json`
 * or the same shapes used in `config/redirects.js`).
 */
function sourcePatternToMatcher(source: string): RedirectMatcher {
  const raw = source.trim();
  if (!raw.includes(":")) {
    const target = normalizePathname(safeDecode(raw));
    return (p: string) => normalizePathname(safeDecode(p)) === target;
  }

  if (raw === "/blog/:category/:slug") {
    return (p: string) => /^\/blog\/[^/]+\/[^/]+$/.test(normalizePathname(p));
  }

  const pathStar = raw.match(/^(.+)\/:path\*$/);
  if (pathStar) {
    const prefix = normalizePathname(pathStar[1]!);
    return (p: string) => {
      const pn = normalizePathname(p);
      return pn === prefix || pn.startsWith(`${prefix}/`);
    };
  }

  // Unknown pattern - do not exclude paths (avoid hiding real routes)
  return () => false;
}

let cachedMatchers: RedirectMatcher[] | null = null;

function getRedirectSourceMatchers(): RedirectMatcher[] {
  if (cachedMatchers) return cachedMatchers;

  const matchers: RedirectMatcher[] = [];

  const structuralSources = [
    "/blog",
    "/blog/:category/:slug",
    "/app-open",
    ...LOCALE_PREFIXES.map((l) => `/${l}/sitemap`),
  ];
  for (const s of structuralSources) {
    matchers.push(sourcePatternToMatcher(s));
  }

  try {
    const jsonPath = path.join(process.cwd(), "config", "redirects.json");
    const raw = fs.readFileSync(jsonPath, "utf8");
    const data = JSON.parse(raw) as {
      blogRedirects?: { oldSlug?: string; newSlug?: string }[];
      otherRedirects?: { source: string; destination?: string }[];
    };
    for (const r of data.otherRedirects ?? []) {
      if (!r?.source) continue;
      // Grouped retired-locale rules (`/:locale(de|hi|it|zh)/…`) count as one source per locale.
      for (const source of expandRedirectSource(r.source)) {
        if (
          r.destination &&
          !source.includes(":") &&
          !r.destination.includes(":") &&
          normalizePathname(safeDecode(source)) ===
            normalizePathname(safeDecode(r.destination))
        ) {
          // Trailing-slash normalization rule (e.g. "/privacy/" -> "/privacy");
          // do not treat the canonical destination itself as a redirect source (spec: Q6).
          continue;
        }
        matchers.push(sourcePatternToMatcher(source));
      }
    }
    const oldBlogSlugs = new Set<string>();
    for (const b of data.blogRedirects ?? []) {
      const oldLower = safeDecode(String(b?.oldSlug ?? ""))
        .trim()
        .toLowerCase();
      const newLower = safeDecode(String(b?.newSlug ?? ""))
        .trim()
        .toLowerCase();
      if (oldLower && newLower && oldLower !== newLower) {
        oldBlogSlugs.add(oldLower);
      }
    }
    if (oldBlogSlugs.size > 0) {
      matchers.push((p: string) => {
        const normalized = normalizePathname(safeDecode(p)).toLowerCase();
        const match = normalized.match(/^\/resources\/[^/]+\/([^/]+)$/);
        return Boolean(match?.[1] && oldBlogSlugs.has(match[1]));
      });
    }
  } catch {
    // If config is missing in an edge environment, structural rules still apply
  }

  cachedMatchers = matchers;
  return matchers;
}

/**
 * True if this pathname is the **source** of a 301/308 in `next.config` redirects
 * (canonical URL is the destination - list that instead on the HTML sitemap).
 */
export function isNextRedirectSourcePath(pathname: string): boolean {
  const p = normalizePathname(pathname);
  return getRedirectSourceMatchers().some((m) => m(p));
}
