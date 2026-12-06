const redirectsConfig = require("./redirects.json");
const { updateSlugTracker } = require("./slug-tracker.js");
const { getCanonicalResourcePathForSlug } = require("./resource-slug-utils.js");
const {
  buildLocaleGlobalRedirects,
} = require("../lib/redirects/locale-global-redirects.js");

// Cache serverLogger to avoid repeated imports
let serverLoggerCache = null;

/**
 * Get server logger instance (with fallback to console)
 */
async function getLogger() {
  if (serverLoggerCache) {
    return serverLoggerCache;
  }
  try {
    const { serverLogger } = await import("../lib/serverLogger.js");
    serverLoggerCache = serverLogger;
    return serverLogger;
  } catch (error) {
    // Return console-based logger if serverLogger unavailable
    return {
      info: (msg, ctx) => console.info(`[Redirects] ${msg}`),
      warn: (msg, ctx) => console.warn(`[Redirects] ${msg}`),
    };
  }
}

/**
 * Generates redirect rules from redirects configuration
 * Handles URL encoding variations and case-insensitive matching for blog redirects
 * IMPORTANT: Preserves exact case of newSlug to match Strapi's case-sensitive slugs
 *
 * Automatically detects slug changes from Strapi and merges with manual redirects
 */
async function generateRedirects(options = {}) {
  const redirects = [];
  const includeAutoDetected = options.includeAutoDetected !== false;

  // Auto-detect redirects from Strapi slug changes
  // SKIP in development mode to prevent blocking localhost startup
  let autoDetectedRedirects = [];
  const isDevelopment = process.env.NODE_ENV === "development";
  const isStaticBuild =
    process.env.PINEGEN_STATIC_BUILD === "1" ||
    process.env.NEXT_PHASE === "phase-production-build";
  const allowBuildSlugTracker =
    process.env.PINEGEN_ENABLE_BUILD_SLUG_TRACKER === "1";

  // Completely skip auto-detection in development to prevent any blocking
  const { getStrapiUrl } = require("../lib/serverPublicConfig.js");
  if (
    includeAutoDetected &&
    !isDevelopment &&
    (!isStaticBuild || allowBuildSlugTracker) &&
    getStrapiUrl()
  ) {
    try {
      // Use Promise.race to timeout after 2 seconds to prevent blocking
      autoDetectedRedirects = await Promise.race([
        updateSlugTracker(),
        new Promise((resolve) => setTimeout(() => resolve([]), 2000)),
      ]);
      if (autoDetectedRedirects && autoDetectedRedirects.length > 0) {
        const logger = await getLogger();
        await logger.info(
          `Auto-detected ${autoDetectedRedirects.length} redirects from Strapi`,
          {
            module: "redirects",
            fileName: "redirects.js",
            redirectCount: autoDetectedRedirects.length,
          },
        );
      }
    } catch (error) {
      // Don't block build/startup if slug tracker fails - silently continue
      autoDetectedRedirects = [];
    }
  }

  // Combine manual and auto-detected redirects
  const allBlogRedirects = [
    ...(redirectsConfig.blogRedirects || []),
    ...autoDetectedRedirects,
  ];

  // Remove duplicates (same oldSlug -> newSlug)
  const uniqueRedirects = new Map();
  allBlogRedirects.forEach((redirect) => {
    const key = `${redirect.oldSlug}->${redirect.newSlug}`;
    if (!uniqueRedirects.has(key)) {
      uniqueRedirects.set(key, redirect);
    }
  });

  const finalBlogRedirects = Array.from(uniqueRedirects.values());

  // Process other redirects (non-blog) FIRST so explicit rules take precedence,
  // deferring broad locale catch-alls (`/{locale}/:path*`, `/ar/:path+`) until
  // after `buildLocaleGlobalRedirects()` and `/{loc}/sitemap` so exact 1-hop
  // rules (e.g. `/de/register` -> `/`, `/de/forgot-password` -> `/`) are never
  // shadowed by catch-alls.
  const broadCatchAllRedirects = [];
  const isBroadLocaleCatchAll = (source) =>
    /^\/(ar|de|hi|it|zh)\/:path[\*\+]$/.test(source);

  if (redirectsConfig.otherRedirects) {
    redirectsConfig.otherRedirects.forEach((redirect) => {
      // Skip documentation-only entries ({ "_comment": "..." }) in redirects.json
      if (!redirect?.source || !redirect?.destination) {
        return;
      }

      const entry = {
        source: redirect.source,
        destination: redirect.destination,
      };
      // Use statusCode (e.g. 301) or permanent (308/307); Next.js does not allow both
      if (redirect.statusCode != null) {
        entry.statusCode = redirect.statusCode;
      } else {
        entry.permanent = redirect.permanent !== false;
      }
      if (isBroadLocaleCatchAll(entry.source)) {
        broadCatchAllRedirects.push(entry);
      } else {
        redirects.push(entry);
      }
    });
  }

  for (const redirect of buildLocaleGlobalRedirects()) {
    redirects.push({
      source: redirect.source,
      destination: redirect.destination,
      statusCode: redirect.statusCode,
    });
  }

  // Legacy blog route handling:
  // - Keep only the "structural" redirects that don't require data lookups.
  // - Do NOT redirect `/blog/:slug` here; that mapping requires resolving the
  //   resource category at runtime (handled by `proxy.ts`).
  //
  // This avoids redirect loops and prevents `/blog/*` from collapsing to `/resources`.
  redirects.push({
    source: "/blog",
    destination: "/resources",
    permanent: true,
  });
  redirects.push({
    source: "/blog/:category/:slug",
    destination: "/resources/:category/:slug",
    permanent: true,
  });

  // Localized /{locale}/sitemap has no page - canonical HTML sitemap is /sitemap only
  const sitemapLocalePrefixes = ["ar", "de", "fr", "hi", "it", "zh"];
  for (const loc of sitemapLocalePrefixes) {
    redirects.push({
      source: `/${loc}/sitemap`,
      destination: "/sitemap",
      permanent: true,
    });
  }

  // Append broad locale catch-alls after all explicit locale rules
  for (const entry of broadCatchAllRedirects) {
    redirects.push(entry);
  }

  // Removed placeholder page; keep old deep links working
  redirects.push({
    source: "/app-open",
    destination: "/",
    permanent: true,
  });

  // Process blog redirects - generate multiple variations for each redirect
  if (finalBlogRedirects.length > 0) {
    for (const { oldSlug, newSlug, newCategory } of finalBlogRedirects) {
      // IMPORTANT: newSlug is used as-is to preserve exact case from Strapi
      // This ensures case-sensitive slugs in Strapi are matched correctly
      const canonicalDestination = await getCanonicalResourcePathForSlug(
        newSlug,
        {
          categoryId: newCategory,
        },
      );

      // Helper function to generate all variations of a slug
      const generateSlugVariations = (slug) => {
        const variations = new Set();

        // Original slug (preserves case)
        variations.add(slug);

        // URL-encoded version
        const encoded = encodeURIComponent(slug);
        if (encoded !== slug) {
          variations.add(encoded);
        }

        // Lowercase version
        const lower = slug.toLowerCase();
        if (lower !== slug) {
          variations.add(lower);
        }

        // Uppercase version
        const upper = slug.toUpperCase();
        if (upper !== slug && upper !== lower) {
          variations.add(upper);
        }

        // URL-encoded lowercase
        const encodedLower = encodeURIComponent(lower);
        if (encodedLower !== lower && encodedLower !== encoded) {
          variations.add(encodedLower);
        }

        // URL-encoded uppercase
        const encodedUpper = encodeURIComponent(upper);
        if (
          encodedUpper !== upper &&
          encodedUpper !== encoded &&
          encodedUpper !== encodedLower
        ) {
          variations.add(encodedUpper);
        }

        return Array.from(variations);
      };

      // Generate all variations of the old slug and redirect to exact newSlug
      const oldSlugVariations = generateSlugVariations(oldSlug);
      oldSlugVariations.forEach((oldVariant) => {
        redirects.push({
          source: `/blog/${oldVariant}`,
          destination: canonicalDestination,
          permanent: true,
        });
      });

      // Also generate redirects for newSlug variations to normalize to exact case
      // This handles cases where someone accesses the new slug with wrong case
      // IMPORTANT: Only create redirects for variations that are actually different
      // and don't conflict with the oldSlug redirects (to prevent loops)
      const newSlugVariations = generateSlugVariations(newSlug);
      const oldSlugVariationsSet = new Set(generateSlugVariations(oldSlug));

      newSlugVariations.forEach((newVariant) => {
        // Skip if this variation matches the exact newSlug (no redirect needed)
        if (newVariant === newSlug) {
          return;
        }

        // Skip if this variation matches the encoded version of newSlug (no redirect needed)
        const encodedNewSlug = encodeURIComponent(newSlug);
        if (newVariant === encodedNewSlug) {
          return;
        }

        // CRITICAL: Skip if this variation matches any oldSlug variation
        // This prevents redirect loops where oldSlug redirects to newSlug,
        // but then a newSlug variation redirects back to oldSlug
        if (oldSlugVariationsSet.has(newVariant)) {
          return;
        }

        // Only create redirect if source and destination are different after normalization
        const normalizedSource = decodeURIComponent(newVariant).toLowerCase();
        const normalizedDestination = decodeURIComponent(newSlug).toLowerCase();
        if (normalizedSource === normalizedDestination) {
          return;
        }

        redirects.push({
          source: `/blog/${newVariant}`,
          destination: canonicalDestination,
          permanent: true,
        });
      });
    }
  }

  // Final deduplication and validation to prevent redirect loops
  const seenSources = new Set();
  const finalRedirects = [];
  const logger = await getLogger();

  for (const redirect of redirects) {
    if (!redirect?.source || !redirect?.destination) {
      continue;
    }

    // Skip duplicate sources (earlier explicit rule takes precedence)
    if (seenSources.has(redirect.source)) {
      continue;
    }

    // CRITICAL: Prevent redirect loops - never redirect to the same path
    // Normalize both source and destination for comparison
    try {
      // Skip loop check for dynamic pattern redirects (e.g. /blog/:category/:slug)
      // because parameter placeholders cannot be reliably compared as concrete paths.
      const hasDynamicPattern =
        redirect.source.includes(":") || redirect.destination.includes(":");
      if (hasDynamicPattern) {
        seenSources.add(redirect.source);
        finalRedirects.push(redirect);
        continue;
      }

      // Skip loop check for catch-all redirects (e.g. /blog/:path* -> /resources/:path*)
      if (
        redirect.source.includes(":path*") ||
        redirect.destination.includes(":path*")
      ) {
        seenSources.add(redirect.source);
        finalRedirects.push(redirect);
        continue;
      }

      let normalizedSource = decodeURIComponent(redirect.source)
        .toLowerCase()
        .trim();
      let normalizedDestination = decodeURIComponent(redirect.destination)
        .toLowerCase()
        .trim();

      if (normalizedSource === normalizedDestination) {
        await logger.warn(
          `Skipping redirect loop: ${redirect.source} -> ${redirect.destination}`,
          {
            module: "redirects",
            fileName: "redirects.js",
            source: redirect.source,
            destination: redirect.destination,
          },
        );
        continue;
      }
    } catch (e) {
      // If decoding fails, compare as-is (shouldn't happen, but be safe)
      if (redirect.source === redirect.destination) {
        await logger.warn(
          `Skipping redirect loop (exact match): ${redirect.source} -> ${redirect.destination}`,
          {
            module: "redirects",
            fileName: "redirects.js",
            source: redirect.source,
            destination: redirect.destination,
          },
        );
        continue;
      }
    }

    seenSources.add(redirect.source);
    finalRedirects.push(redirect);
  }

  return finalRedirects;
}

module.exports = {
  generateRedirects,
  redirectsConfig,
};
