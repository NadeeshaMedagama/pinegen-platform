/**
 * General `noindex` and non-self-canonical detection for `SchemaPlatform` (spec: Q4 · N30 · D18).
 *
 * When a route's resolved `robots` directive is `noindex` (whether from CMS `cms_route_seo`,
 * Next.js route metadata, or page code) OR when the page's canonical URL points to a different
 * URL than the page's own URL (`pageUrl`), `BasePageTemplate` suppresses the page `@graph`.
 */

function hasNoIndexToken(value: string): boolean {
  return /\bnoindex\b/i.test(value);
}

/**
 * Return `true` when `robots` resolves to `noindex` across all supported shapes:
 * - directive strings (`"noindex"`, `"noindex, follow"`)
 * - boolean `false`
 * - Next.js `Metadata["robots"]` objects (`{ index: false }`, `{ googleBot: { index: false } }`)
 * - CMS records (`{ noindex: true }`, `{ noIndex: true }`, `{ robots: "noindex,follow" }`)
 */
export function isNoIndexRobots(robots: unknown): boolean {
  if (robots === undefined || robots === null) {
    return false;
  }
  if (robots === false) {
    return true;
  }
  if (typeof robots === "string") {
    return hasNoIndexToken(robots);
  }
  if (typeof robots !== "object") {
    return false;
  }

  const record = robots as Record<string, unknown>;
  if (
    record.index === false ||
    record.noindex === true ||
    record.noIndex === true
  ) {
    return true;
  }
  if (typeof record.index === "string" && hasNoIndexToken(record.index)) {
    return true;
  }
  if (typeof record.robots === "string" && hasNoIndexToken(record.robots)) {
    return true;
  }

  const googleBot = record.googleBot;
  if (typeof googleBot === "string" && hasNoIndexToken(googleBot)) {
    return true;
  }
  if (googleBot && typeof googleBot === "object") {
    const gb = googleBot as Record<string, unknown>;
    if (gb.index === false || gb.noindex === true || gb.noIndex === true) {
      return true;
    }
  }

  return false;
}

function normalizeComparableUrl(rawUrl: string, siteOrigin: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const base = siteOrigin.trim().replace(/\/+$/, "");
  const full = trimmed.startsWith("/") ? `${base}${trimmed}` : trimmed;

  try {
    const parsed = new URL(full);
    const origin = parsed.origin.toLowerCase();
    const pathname =
      parsed.pathname === "/"
        ? "/"
        : parsed.pathname.replace(/\/+$/, "") || "/";
    return `${origin}${pathname}${parsed.search}`;
  } catch {
    return null;
  }
}

/**
 * Return `true` when `pageUrl` is provided and resolves to a different URL than `canonicalUrl`.
 */
export function isNonSelfCanonical(
  canonicalUrl: string,
  pageUrl: string | undefined,
  siteOrigin: string,
): boolean {
  if (typeof pageUrl !== "string" || !pageUrl.trim()) {
    return false;
  }
  const normalizedCanonical = normalizeComparableUrl(canonicalUrl, siteOrigin);
  const normalizedPage = normalizeComparableUrl(pageUrl, siteOrigin);
  if (!normalizedCanonical || !normalizedPage) {
    return false;
  }
  return normalizedCanonical !== normalizedPage;
}
