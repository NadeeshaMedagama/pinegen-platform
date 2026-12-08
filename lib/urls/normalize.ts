/**
 * Canonical URL policy for PineGen AI.
 *
 * - Site root: path `/`, absolute URL ends with `/` (https://example.com/)
 * - All other paths: no trailing slash (https://example.com/pricing)
 *
 * Use these helpers for canonicals, sitemaps, internal links, and redirects.
 */

export type UrlPathInput = string;

/** Normalize a pathname: leading slash, no trailing slash except `/`. */
export function normalizePath(path: UrlPathInput): string {
  if (!path || path === "/") return "/";
  const withLeading = path.startsWith("/") ? path : `/${path}`;
  return withLeading.length > 1 && withLeading.endsWith("/")
    ? withLeading.slice(0, -1)
    : withLeading;
}

/** Strip trailing slashes from an origin (https://example.com). */
export function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, "");
}

/**
 * Build an absolute URL using the site-wide trailing-slash policy.
 */
export function formatAbsoluteUrl(path: UrlPathInput, origin: string): string {
  const normalized = normalizePath(path);
  const base = normalizeOrigin(origin);
  if (normalized === "/") {
    return `${base}/`;
  }
  return `${base}${normalized}`;
}

/**
 * Format an hreflang alternate URL.
 * Matches canonical URL format (homepage ends with `/`, sub-pages omit trailing slashes).
 */
export function formatHreflangAbsoluteUrl(
  path: UrlPathInput,
  origin: string,
  _hreflang?: string,
): string {
  return formatAbsoluteUrl(path, origin);
}

/**
 * When a request pathname has a non-canonical trailing slash, return the
 * canonical pathname to redirect to; otherwise `null`.
 */
export function trailingSlashRedirectTarget(pathname: string): string | null {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return null;
}
