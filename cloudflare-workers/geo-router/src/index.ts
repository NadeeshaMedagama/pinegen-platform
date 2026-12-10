/**
 * Cloudflare Worker - PineGen AI edge geo-router.
 *
 * ARCHITECTURE NOTE
 * ─────────────────
 * This Worker runs at the Cloudflare edge BEFORE the Next.js origin server.
 * It cannot import from the Next.js app at bundle time, so the routing
 * constants below are intentionally inlined.
 *
 * CANONICAL SOURCE OF TRUTH for these constants:
 *   lib/geo/geo-constants.ts
 *
 * When you change a constant there, update the matching block here as well.
 * The section headers below are keyed to the export names in geo-constants.ts.
 *
 * BEHAVIOUR
 * ─────────
 *  1. Reads CF-IPCountry (no external IP API call needed).
 *  2. Every request to a global path → 302 to the matching regional URL.
 *  3. CF-IPCountry wins on global paths (cookie is hint + opt-out only).
 *  4. ?region=global or pinegen_geo_optout=1 → pass through unchanged.
 *  5. GCC sub-pages route directly to /ar (landing-only).
 *
 * DEPLOY
 *   cd cloudflare-workers/geo-router && npx wrangler deploy
 *
 * ROUTE
 *   pinegen.ai/*  (configure in Cloudflare dashboard or wrangler.toml)
 */

export interface Env {
  /** Set to "false" to disable geo redirects at the edge */
  GEO_REDIRECT_ENABLED?: string;
  /** Comma-separated hostnames to skip (e.g. staging, CMS editor host) */
  GEO_SKIP_HOSTS?: string;
}

// ─── Constants (keep in sync with lib/geo/geo-constants.ts) ─────────────────

/** REGION_COOKIE_NAME */
const REGION_COOKIE = "pinegen_region";

/** REGION_COOKIE_MAX_AGE */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** GEO_OPTOUT_COOKIE */
const GEO_OPTOUT_COOKIE = "pinegen_geo_optout";

/** REGION_MANUAL_COOKIE */
const REGION_MANUAL_COOKIE = "pinegen_region_manual";

/** GEO_OPTOUT_QUERY */
const GEO_OPTOUT_QUERY = "region";

/** CF_COUNTRY_TO_REGION */
const CF_COUNTRY_TO_REGION: Record<string, string> = {
  // English-language geo regions
  US: "us",
  GB: "uk",
  UK: "uk",
  IE: "uk",
  AU: "au",
  NZ: "au",
  SG: "sg",
  CA: "ca",
  ZA: "za",
  PH: "ph",
  TR: "tr",
  TH: "th",
  PL: "pl",
  NL: "nl",
  FR: "fr",
  // GCC / Arabic  - Gulf Cooperation Council countries only
  AE: "ar",
  SA: "ar",
  QA: "ar",
  KW: "ar",
  BH: "ar",
  OM: "ar",
};

/** REGION_BASE_PATHS */
const REGION_BASE: Record<string, string> = {
  us: "/us",
  uk: "/uk",
  au: "/au",
  sg: "/sg",
  ar: "/ar",
  tr: "/tr",
  ca: "/ca",
  sa: "/sa",
  ae: "/ae",
  za: "/za",
  ph: "/ph",
  th: "/th",
  pl: "/pl",
  nl: "/nl",
  fr: "/fr",
};

/** GCC_ARABIC_LANDING_PATH */
const GCC_ARABIC_LANDING_PATH = "/ar";

/** REGION_SHARED_PAGES */
const REGION_PAGES = [
  "pricing",
  "frequently-asked-questions",
  "contact-us",
  "features",
];

/** REGIONAL_SUPPORT_REGIONS - see lib/geo/geo-constants.ts */
const REGIONAL_SUPPORT = new Set([]);

/** US_ONLY_SUBPATHS - keep in sync with lib/geo/geo-constants.ts */
const US_ONLY = new Set(["user-manual"]);

const USER_MANUAL_REGIONS = new Set([
  "us",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
]);

const FEATURES_REGIONS = new Set([
  "us",
  "uk",
  "au",
  "sg",
  "tr",
  "ca",
  "sa",
  "ae",
  "za",
  "ph",
  "th",
  "pl",
  "nl",
  "fr",
]);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function getCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("Cookie") || "";
  const match = raw
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? (match.split("=")[1]?.trim() ?? null) : null;
}

function getRegionFromPath(pathname: string): string {
  const seg = pathname.split("/")[1];
  return seg && REGION_BASE[seg] ? seg : "global";
}

/** regionalEquivalentPath equivalent - see lib/geo/cloudflare-region.ts */
function regionalEquivalent(region: string, pathname: string): string | null {
  const path = normalizePath(pathname);
  if (region === "global" || !REGION_BASE[region]) return null;
  if (path === "/") {
    return region === "ar" ? GCC_ARABIC_LANDING_PATH : REGION_BASE[region];
  }
  const sub = path.replace(/^\//, "");
  if (REGION_PAGES.includes(sub)) {
    if (region === "ar") return GCC_ARABIC_LANDING_PATH;
    return `${REGION_BASE[region]}/${sub}`;
  }
  if (sub === "support" && REGIONAL_SUPPORT.has(region)) {
    return `${REGION_BASE[region]}/support`;
  }
  if (
    USER_MANUAL_REGIONS.has(region) &&
    (sub === "user-manual" || sub === "help-center/user-manual")
  ) {
    return `${REGION_BASE[region]}/user-manual`;
  }
  if (FEATURES_REGIONS.has(region) && sub === "features") {
    return `${REGION_BASE[region]}/features`;
  }
  if (region === "us" && US_ONLY.has(sub)) return `/us/${sub}`;
  return null;
}

function regionalUnavailableFallback(
  pathname: string,
): { region: string; target: string } | null {
  const path = normalizePath(pathname);
  const region = getRegionFromPath(path);
  if (region === "global") return null;

  if (region === "ar") {
    return path === GCC_ARABIC_LANDING_PATH
      ? null
      : { region, target: GCC_ARABIC_LANDING_PATH };
  }

  const base = REGION_BASE[region];
  if (!base || path === base) return null;

  const subpath = path.slice(base.length).replace(/^\/+/, "");
  if (!subpath) return null;

  const segments = subpath.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";

  if (segments.length === 1 && REGION_PAGES.includes(firstSegment)) {
    return null;
  }
  if (firstSegment === "support" && REGIONAL_SUPPORT.has(region)) {
    return null;
  }
  if (
    USER_MANUAL_REGIONS.has(region) &&
    firstSegment === "user-manual" &&
    segments.length <= 2
  ) {
    return null;
  }
  if (
    FEATURES_REGIONS.has(region) &&
    firstSegment === "features" &&
    segments.length === 1
  ) {
    return null;
  }
  if (
    region === "us" &&
    firstSegment &&
    US_ONLY.has(firstSegment) &&
    segments.length <= 2
  ) {
    return null;
  }

  return { region, target: base };
}

/** shouldSkipGeoRouting equivalent - see lib/geo/cloudflare-region.ts */
function shouldSkip(pathname: string): boolean {
  const path = normalizePath(pathname);
  if (
    path.startsWith("/api/") ||
    path.startsWith("/app") ||
    path.startsWith("/_next/") ||
    path.startsWith("/cms-editor-space") ||
    path.startsWith("/admin") ||
    path.startsWith("/resources") ||
    path.startsWith("/help-center")
  ) {
    return true;
  }
  const exactSkip = new Set([
    "/login",
    "/signup",
    "/signup/success",
    "/payment-success",
    "/payment/success",
    "/paddle-checkout",
    "/sitemap.xml",
    "/robots.txt",
    "/trial",
    "/privacy",
    "/refund",
    "/terms",
    "/terms-and-conditions",
    "/terms-of-service",
  ]);
  if (exactSkip.has(path)) return true;
  // Global-only content hubs not duplicated per geo region
  if (
    path === "/blog" ||
    path.startsWith("/blog/") ||
    path === "/learn-in-depth" ||
    path.startsWith("/learn-in-depth/") ||
    path === "/help-center" ||
    path.startsWith("/help-center/") ||
    path === GCC_ARABIC_LANDING_PATH ||
    path === "/status"
  ) {
    return true;
  }
  return false;
}

function makeRegionCookie(region: string): string {
  return `${REGION_COOKIE}=${region}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax; Secure`;
}

function makeManualCookie(enabled: boolean): string {
  if (enabled) {
    return `${REGION_MANUAL_COOKIE}=1; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax; Secure; HttpOnly`;
  }
  return `${REGION_MANUAL_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`;
}

function makeOptOutCookie(enabled: boolean): string {
  if (enabled) {
    return `${GEO_OPTOUT_COOKIE}=1; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax; Secure; HttpOnly`;
  }
  return `${GEO_OPTOUT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`;
}

function isManualSelection(request: Request): boolean {
  return getCookie(request, REGION_MANUAL_COOKIE) === "1";
}

function savedGeoRegion(request: Request): string | null {
  const value = getCookie(request, REGION_COOKIE);
  if (!value || value === "global" || !REGION_BASE[value]) return null;
  return value;
}

const GEO_REDIRECT_CACHE_CONTROL = "private, no-store, max-age=0";

function sanitizeGeoRedirectSearch(search: string): string {
  if (!search) return "";
  try {
    const params = new URLSearchParams(
      search.startsWith("?") ? search.slice(1) : search,
    );
    params.delete("cf_country");
    params.delete(GEO_OPTOUT_QUERY);
    const serialized = params.toString();
    return serialized ? `?${serialized}` : "";
  } catch {
    return "";
  }
}

function applyGeoRedirectHeaders(
  res: Response,
  region: string,
  country?: string,
): Response {
  res.headers.set("Cache-Control", GEO_REDIRECT_CACHE_CONTROL);
  res.headers.set("Pragma", "no-cache");
  res.headers.set("X-PineGen-Geo-Region", region);
  if (country) {
    res.headers.set("X-PineGen-Geo-Country", country);
  }
  return res;
}

// ─── Worker entry point ───────────────────────────────────────────────────────

const CRAWLER_USER_AGENT_RE =
  /googlebot|adsbot-google|apis-google|mediapartners-google|google-inspectiontool|bingbot|msnbot|applebot|duckduckbot|baiduspider|yandexbot|slurp|facebot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|gptbot|oai-searchbot|chatgpt-user|claudebot|anthropic-ai|perplexitybot|ccbot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|pinegen-schema-check/i;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (env.GEO_REDIRECT_ENABLED === "false") {
      return fetch(request);
    }

    const url = new URL(request.url);

    // Skip configured hosts (e.g. staging)
    const skipHosts = (env.GEO_SKIP_HOSTS || "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    if (skipHosts.includes(url.hostname.toLowerCase())) {
      return fetch(request);
    }

    // URL-only redirect for unavailable regional subpaths (e.g. /uk/about-us -> /uk):
    // must run BEFORE the crawler check so browsers and search engines get identical responses.
    const path = normalizePath(url.pathname);
    const unavailableRegionalPath = regionalUnavailableFallback(path);
    if (unavailableRegionalPath) {
      const dest = new URL(
        unavailableRegionalPath.target + url.search,
        url.origin,
      );
      const res = Response.redirect(dest.toString(), 302);
      res.headers.append(
        "Set-Cookie",
        makeRegionCookie(unavailableRegionalPath.region),
      );
      return applyGeoRedirectHeaders(res, unavailableRegionalPath.region);
    }

    // Crawlers skip only country/cookie-based geo-redirects (spec: N13 / D13).
    const userAgent = request.headers.get("user-agent") || "";
    if (userAgent && CRAWLER_USER_AGENT_RE.test(userAgent)) {
      return fetch(request);
    }

    if (shouldSkip(path)) {
      return fetch(request);
    }

    const pathRegion = getRegionFromPath(path);

    // Already on a regional URL - pass through; honor sticky manual over deep-link prefix
    if (pathRegion !== "global") {
      const res = await fetch(request);
      const cookieRegion = isManualSelection(request)
        ? (savedGeoRegion(request) ?? pathRegion)
        : pathRegion;
      if (getCookie(request, REGION_COOKIE) !== cookieRegion) {
        const next = new Response(res.body, res);
        next.headers.append("Set-Cookie", makeRegionCookie(cookieRegion));
        return next;
      }
      return res;
    }

    // Global opt-out: ?region=global, pinegen_geo_optout=1, or pinegen_region=global
    const optOut =
      getCookie(request, GEO_OPTOUT_COOKIE) === "1" ||
      getCookie(request, REGION_COOKIE) === "global" ||
      url.searchParams.get(GEO_OPTOUT_QUERY) === "global";
    if (optOut) {
      return fetch(request);
    }

    // Manual ?region=<code> override
    const queryRegion = url.searchParams
      .get(GEO_OPTOUT_QUERY)
      ?.trim()
      .toLowerCase();
    if (queryRegion && queryRegion !== "global" && REGION_BASE[queryRegion]) {
      const target =
        regionalEquivalent(queryRegion, path) ?? REGION_BASE[queryRegion];
      if (target && target !== path) {
        const dest = new URL(
          target + sanitizeGeoRedirectSearch(url.search),
          url.origin,
        );
        const res = Response.redirect(dest.toString(), 302);
        res.headers.append("Set-Cookie", makeRegionCookie(queryRegion));
        res.headers.append("Set-Cookie", makeManualCookie(true));
        res.headers.append("Set-Cookie", makeOptOutCookie(false));
        return applyGeoRedirectHeaders(res, queryRegion);
      }
      if (target === path) {
        const res = await fetch(request);
        const next = new Response(res.body, res);
        next.headers.append("Set-Cookie", makeRegionCookie(queryRegion));
        next.headers.append("Set-Cookie", makeManualCookie(true));
        next.headers.append("Set-Cookie", makeOptOutCookie(false));
        return next;
      }
    }

    if (isManualSelection(request)) {
      const manualRegion = savedGeoRegion(request);
      if (manualRegion) {
        const target =
          regionalEquivalent(manualRegion, path) ?? REGION_BASE[manualRegion];
        if (target && target !== path) {
          const dest = new URL(
            target + sanitizeGeoRedirectSearch(url.search),
            url.origin,
          );
          const res = Response.redirect(dest.toString(), 302);
          res.headers.append("Set-Cookie", makeRegionCookie(manualRegion));
          return applyGeoRedirectHeaders(res, manualRegion);
        }
      }
    }

    // CF-IPCountry detection
    const cfCountry = request.headers.get("CF-IPCountry")?.trim().toUpperCase();
    const detected =
      cfCountry && cfCountry !== "XX" && cfCountry !== "T1"
        ? (CF_COUNTRY_TO_REGION[cfCountry] ?? "global")
        : "global";

    if (detected === "global") {
      return fetch(request);
    }

    // Match resolveGeoRouting: only redirect when a regional equivalent exists.
    const target = regionalEquivalent(detected, path);
    if (!target || target === path) {
      return fetch(request);
    }

    const dest = new URL(
      target + sanitizeGeoRedirectSearch(url.search),
      url.origin,
    );
    const res = Response.redirect(dest.toString(), 302);
    res.headers.append("Set-Cookie", makeRegionCookie(detected));
    return applyGeoRedirectHeaders(res, detected, cfCountry || "");
  },
};
