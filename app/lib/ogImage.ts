import type { Metadata } from "next";

/**
 * Social platforms cache og:image by full URL. When you replace public/og.png,
 * bump OG_IMAGE_CACHE_KEY so previews use the new asset without waiting on stale CDN scraper cache.
 */
export const OG_IMAGE_CACHE_KEY = "20250330";

export const ogImagePath = `/og.png?v=${OG_IMAGE_CACHE_KEY}`;

export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;
export const DEFAULT_OG_IMAGE_ALT =
  "PineGen AI - Generate Pine Script strategies with AI";

const PLACEHOLDER_IMAGE_PATH = "/placeholder-image.jpg";
const DEFAULT_SITE_ORIGIN = "https://www.pinegen.ai";

export function ogImageAbsoluteUrl(siteOrigin: string): string {
  const base = siteOrigin.replace(/\/+$/, "");
  return `${base}${ogImagePath}`;
}

export interface SocialImageOptions {
  readonly origin?: string;
  readonly imageUrl?: string | null;
  readonly width?: number;
  readonly height?: number;
  readonly alt?: string;
}

function extractOriginFromUrl(candidate: unknown): string | undefined {
  if (typeof candidate !== "string" && !(candidate instanceof URL)) {
    return undefined;
  }
  const raw = String(candidate).trim();
  if (!/^https?:\/\//i.test(raw)) return undefined;
  try {
    return new URL(raw).origin;
  } catch {
    return undefined;
  }
}

function resolveMetadataOrigin(
  metadata: Metadata,
  explicitOrigin?: string,
): string {
  if (explicitOrigin && /^https?:\/\//i.test(explicitOrigin.trim())) {
    return explicitOrigin.trim().replace(/\/+$/, "");
  }
  const ogUrl =
    metadata.openGraph &&
    typeof metadata.openGraph === "object" &&
    "url" in metadata.openGraph
      ? (metadata.openGraph as { url?: unknown }).url
      : undefined;
  const fromOg = extractOriginFromUrl(ogUrl);
  if (fromOg) return fromOg;

  const canonical =
    metadata.alternates &&
    typeof metadata.alternates === "object" &&
    "canonical" in metadata.alternates
      ? (metadata.alternates as { canonical?: unknown }).canonical
      : undefined;
  const fromCanonical = extractOriginFromUrl(canonical);
  if (fromCanonical) return fromCanonical;

  const envOrigin = process.env.NEXT_PUBLIC_MAIN_DOMAIN?.trim();
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    return envOrigin.replace(/\/+$/, "");
  }
  return DEFAULT_SITE_ORIGIN;
}

function normalizeImageCandidateUrl(
  rawUrl: string | undefined | null,
  origin: string,
): string | undefined {
  if (typeof rawUrl !== "string") return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === PLACEHOLDER_IMAGE_PATH) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `${origin.replace(/\/+$/, "")}${trimmed}`;
  }
  return undefined;
}

function inspectExistingOgImage(
  openGraph: Metadata["openGraph"],
  origin: string,
): {
  url?: string;
  width?: number;
  height?: number;
  alt?: string;
} {
  if (!openGraph || typeof openGraph !== "object" || !("images" in openGraph)) {
    return {};
  }
  const rawImages = (openGraph as { images?: unknown }).images;
  const first = Array.isArray(rawImages) ? rawImages[0] : rawImages;
  if (!first) return {};

  if (typeof first === "string" || first instanceof URL) {
    return { url: normalizeImageCandidateUrl(String(first), origin) };
  }
  if (typeof first === "object") {
    const rec = first as {
      url?: unknown;
      width?: unknown;
      height?: unknown;
      alt?: unknown;
    };
    const rawUrl =
      typeof rec.url === "string" || rec.url instanceof URL
        ? String(rec.url)
        : undefined;
    return {
      url: normalizeImageCandidateUrl(rawUrl, origin),
      width:
        typeof rec.width === "number" && rec.width > 0 ? rec.width : undefined,
      height:
        typeof rec.height === "number" && rec.height > 0
          ? rec.height
          : undefined,
      alt:
        typeof rec.alt === "string" && rec.alt.trim()
          ? rec.alt.trim()
          : undefined,
    };
  }
  return {};
}

/**
 * Shared social image merger (spec: Q1 · WebPage.primaryImageOfPage parity).
 * Guarantees that any route `Metadata` object retains `openGraph.images` and `twitter.images`
 * with `url` and `alt`, matching `WebPage.primaryImageOfPage`. Emits `1200×630` for the default
 * site `/og.png`, uses the caller's real dimensions for custom images (e.g. Strapi covers), and
 * omits `width`/`height` when unknown rather than reporting incorrect dimensions.
 */
export function withDefaultSocialImages(
  metadata: Metadata,
  options: SocialImageOptions = {},
): Metadata {
  const origin = resolveMetadataOrigin(metadata, options.origin);
  const existing = inspectExistingOgImage(metadata.openGraph, origin);
  const defaultOgUrl = ogImageAbsoluteUrl(origin);

  const resolvedUrl =
    normalizeImageCandidateUrl(options.imageUrl, origin) ??
    existing.url ??
    defaultOgUrl;

  const isDefaultSiteImage = resolvedUrl === defaultOgUrl;
  const candidateWidth = options.width ?? (isDefaultSiteImage ? existing.width : existing.url === resolvedUrl ? existing.width : undefined);
  const candidateHeight = options.height ?? (isDefaultSiteImage ? existing.height : existing.url === resolvedUrl ? existing.height : undefined);

  const validWidth =
    typeof candidateWidth === "number" &&
    Number.isInteger(candidateWidth) &&
    candidateWidth > 0
      ? candidateWidth
      : isDefaultSiteImage
        ? DEFAULT_OG_IMAGE_WIDTH
        : undefined;
  const validHeight =
    typeof candidateHeight === "number" &&
    Number.isInteger(candidateHeight) &&
    candidateHeight > 0
      ? candidateHeight
      : isDefaultSiteImage
        ? DEFAULT_OG_IMAGE_HEIGHT
        : undefined;

  const hasKnownDimensions =
    validWidth !== undefined && validHeight !== undefined;

  const metaTitle =
    typeof metadata.title === "string" && metadata.title.trim()
      ? metadata.title.trim()
      : undefined;
  const metaDescription =
    typeof metadata.description === "string" && metadata.description.trim()
      ? metadata.description.trim()
      : undefined;

  const alt =
    (options.alt && options.alt.trim()) ||
    existing.alt ||
    metaTitle ||
    DEFAULT_OG_IMAGE_ALT;

  const imageEntry = {
    url: resolvedUrl,
    ...(hasKnownDimensions ? { width: validWidth, height: validHeight } : {}),
    alt,
  };

  const og =
    metadata.openGraph && typeof metadata.openGraph === "object"
      ? metadata.openGraph
      : {
          ...(metaTitle ? { title: metaTitle } : {}),
          ...(metaDescription ? { description: metaDescription } : {}),
          siteName: "PineGen AI",
          type: "website" as const,
        };

  const tw =
    metadata.twitter && typeof metadata.twitter === "object"
      ? metadata.twitter
      : {
          card: "summary_large_image" as const,
          ...(metaTitle ? { title: metaTitle } : {}),
          ...(metaDescription ? { description: metaDescription } : {}),
        };

  return {
    ...metadata,
    openGraph: {
      ...og,
      images: [imageEntry],
    },
    twitter: {
      ...tw,
      card: "summary_large_image",
      images: [imageEntry],
    },
  };
}
