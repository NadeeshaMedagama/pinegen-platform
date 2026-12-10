/**
 * ImageService: builds absolute og:image, logo, screenshot, and Strapi media URLs without ever
 * emitting a `/placeholder-image.jpg` fallback or relative Strapi URL (spec: A6.5 · D7 · S8 · E4).
 */
import { ogImageAbsoluteUrl } from "@/app/lib/ogImage";
import getConfig from "@/app/utils/config";
import { PRODUCT_FACTS } from "@/lib/schema/config/brand";
import { ORGANIZATION_FACTS } from "@/lib/schema/config/organization";
import { absoluteUrl } from "@/lib/schema/core/fields";
import { silentLogger, type SchemaLogger } from "@/lib/schema/core/logger";
import { SchemaIds } from "@/lib/schema/ids";
import type { ImageObjectInput } from "@/lib/schema/nodes/inline/ImageObjectValue";
import type {
  IImageService,
  ImageInput,
} from "@/lib/schema/services/interfaces";

const DEFAULT_OG_WIDTH = 1200;
const DEFAULT_OG_HEIGHT = 630;
const PLACEHOLDER_PATH = "/placeholder-image.jpg";

export interface ResolvedStrapiMediaImage {
  readonly url: string;
  readonly width?: number;
  readonly height?: number;
}

function parsePositiveInt(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  }
  return undefined;
}

function pickRawMediaInfo(
  media: unknown,
): { url: string; width?: number; height?: number } | null {
  if (!media) return null;

  if (typeof media === "string") {
    const trimmed = media.trim();
    return trimmed && trimmed !== PLACEHOLDER_PATH ? { url: trimmed } : null;
  }

  if (Array.isArray(media)) {
    for (const entry of media) {
      const candidate = pickRawMediaInfo(entry);
      if (candidate) return candidate;
    }
    return null;
  }

  if (typeof media === "object") {
    const record = media as Record<string, unknown>;
    if ("data" in record && record.data !== undefined && record.data !== null) {
      return pickRawMediaInfo(record.data);
    }
    if ("attributes" in record && record.attributes !== undefined && record.attributes !== null) {
      const candidate = pickRawMediaInfo(record.attributes);
      if (candidate) return candidate;
    }
    if (typeof record.url === "string") {
      const trimmed = record.url.trim();
      if (!trimmed || trimmed === PLACEHOLDER_PATH) return null;
      const width = parsePositiveInt(record.width);
      const height = parsePositiveInt(record.height);
      return {
        url: trimmed,
        ...(width !== undefined && height !== undefined ? { width, height } : {}),
      };
    }
  }

  return null;
}

function isValidHttpUrl(url: string): boolean {
  return absoluteUrl.safeParse(url).success;
}

/**
 * Shared converter from any Strapi v4/v5 media shape (or path string) to an absolute http(s) URL
 * plus its real Strapi `width` and `height` when available (spec: Article.image · E4 · S8).
 * Returns `null` rather than a relative `/uploads/...` path or `"/placeholder-image.jpg"`.
 */
export function toAbsoluteStrapiMediaImage(
  media: unknown,
  strapiBaseUrl?: string,
): ResolvedStrapiMediaImage | null {
  const info = pickRawMediaInfo(media);
  if (!info) return null;

  const raw = info.url;
  let resolvedUrl: string | null = null;

  if (/^https?:\/\//i.test(raw)) {
    resolvedUrl = isValidHttpUrl(raw) ? raw : null;
  } else {
    const resolvedBase = (
      strapiBaseUrl ??
      getConfig().STRAPI_URL ??
      ""
    )
      .trim()
      .replace(/\/+$/, "");

    if (!resolvedBase || !isValidHttpUrl(resolvedBase)) {
      return null;
    }

    const relativePath = raw.startsWith("/") ? raw : `/${raw}`;
    const combined = `${resolvedBase}${relativePath}`;
    resolvedUrl = isValidHttpUrl(combined) ? combined : null;
  }

  if (!resolvedUrl) return null;
  return {
    url: resolvedUrl,
    ...(info.width !== undefined && info.height !== undefined
      ? { width: info.width, height: info.height }
      : {}),
  };
}

/**
 * Shared converter from any Strapi v4/v5 media shape (or path string) to an absolute http(s) URL
 * (spec: Article.image · Person.image · S8 · Phase 3 step 4).
 * Uses `strapiBaseUrl ?? getConfig().STRAPI_URL` (trailing slashes stripped). Returns `null` rather than
 * returning a relative `/uploads/...` path or `"/placeholder-image.jpg"`.
 */
export function toAbsoluteStrapiMediaUrl(
  media: unknown,
  strapiBaseUrl?: string,
): string | null {
  return toAbsoluteStrapiMediaImage(media, strapiBaseUrl)?.url ?? null;
}

export interface ImageServiceDeps {
  readonly ids?: SchemaIds;
  readonly logger?: SchemaLogger;
  readonly strapiBaseUrl?: string;
}

export class ImageService implements IImageService {
  private readonly ids: SchemaIds;
  private readonly logger: SchemaLogger;
  private readonly strapiBaseUrl?: string;

  constructor(deps: ImageServiceDeps = {}) {
    this.ids = deps.ids ?? new SchemaIds(getConfig().MAIN_DOMAIN);
    this.logger = deps.logger ?? silentLogger;
    this.strapiBaseUrl = deps.strapiBaseUrl;
  }

  /**
   * Build the `ImageObject` for `WebPage.primaryImageOfPage` from an explicit `og:image` override
   * or the default `/og.png?v=…` (1200×630) (spec: WebPage.primaryImageOfPage · A6.5 · E4).
   */
  ogImage(override?: ImageInput | string | null): ImageObjectInput {
    const defaultImage: ImageObjectInput = {
      url: ogImageAbsoluteUrl(this.ids.root),
      width: DEFAULT_OG_WIDTH,
      height: DEFAULT_OG_HEIGHT,
    };

    if (!override) return defaultImage;

    const rawUrl = typeof override === "string" ? override : override.url;
    const resolvedUrl = this.resolveSiteOrAbsoluteUrl(rawUrl);
    if (!resolvedUrl) {
      this.logger.warn("invalid og:image override dropped; using default og image", {
        node: "ImageObject",
        field: "primaryImageOfPage",
      });
      return defaultImage;
    }

    if (typeof override === "string") {
      return { url: resolvedUrl };
    }

    const width =
      typeof override.width === "number" &&
      Number.isInteger(override.width) &&
      override.width > 0
        ? override.width
        : undefined;
    const height =
      typeof override.height === "number" &&
      Number.isInteger(override.height) &&
      override.height > 0
        ? override.height
        : undefined;

    if (width !== undefined && height !== undefined) {
      return { url: resolvedUrl, width, height };
    }
    if (resolvedUrl === defaultImage.url) {
      return defaultImage;
    }
    return { url: resolvedUrl };
  }

  /** Organization logo `ImageObject` (`/logo-icon.png`, 1014×1014) (spec: Organization.logo · D7). */
  logo(): ImageObjectInput {
    return {
      url: this.ids.absolute(ORGANIZATION_FACTS.logoPath),
      width: ORGANIZATION_FACTS.logoWidth,
      height: ORGANIZATION_FACTS.logoHeight,
    };
  }

  /** Product screenshot `ImageObject` (spec: SoftwareApplication.screenshot · S16). */
  screenshot(): ImageObjectInput {
    return {
      url: this.ids.absolute(PRODUCT_FACTS.screenshotPath),
    };
  }

  /** Convert Strapi media to an absolute URL, logging and returning `null` if it cannot be resolved (spec: S8). */
  toAbsoluteStrapiMediaUrl(
    media: unknown,
    context: {
      readonly template?: string;
      readonly canonicalUrl?: string;
    } = {},
  ): string | null {
    const info = pickRawMediaInfo(media);
    if (!info) return null;

    const resolved = toAbsoluteStrapiMediaUrl(info.url, this.strapiBaseUrl);
    if (!resolved) {
      this.logger.warn(`relative or invalid Strapi media URL dropped: "${info.url}"`, {
        template: context.template,
        canonicalUrl: context.canonicalUrl,
        node: "Article",
        field: "image",
      });
      return null;
    }
    return resolved;
  }

  /**
   * Extract the cover image URL and real dimensions from Strapi post attributes
   * (`desktopView` -> `phoneView` -> `image1`), or `null` if none can be resolved (spec: Article.image · E4 · S8).
   */
  extractPostCoverImage(
    attributes: unknown,
    context: {
      readonly template?: string;
      readonly canonicalUrl?: string;
    } = {},
  ): ResolvedStrapiMediaImage | null {
    if (!attributes || typeof attributes !== "object") return null;
    const record = attributes as Record<string, unknown>;
    const candidates = [record.desktopView, record.phoneView, record.image1];
    for (const candidate of candidates) {
      const info = pickRawMediaInfo(candidate);
      if (!info) continue;
      const resolved = toAbsoluteStrapiMediaImage(candidate, this.strapiBaseUrl);
      if (resolved) return resolved;
      this.logger.warn(`relative or invalid Strapi media URL dropped: "${info.url}"`, {
        template: context.template,
        canonicalUrl: context.canonicalUrl,
        node: "Article",
        field: "image",
      });
    }
    return null;
  }

  /**
   * Extract the cover image URL from Strapi post attributes (`desktopView` -> `phoneView` -> `image1`)
   * as an absolute URL, or `null` if none can be resolved (spec: Article.image · S8).
   */
  extractPostCoverUrl(
    attributes: unknown,
    context: {
      readonly template?: string;
      readonly canonicalUrl?: string;
    } = {},
  ): string | null {
    return this.extractPostCoverImage(attributes, context)?.url ?? null;
  }

  private resolveSiteOrAbsoluteUrl(rawUrl: string | undefined): string | null {
    if (typeof rawUrl !== "string") return null;
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed === PLACEHOLDER_PATH) return null;
    if (/^https?:\/\//i.test(trimmed)) {
      return isValidHttpUrl(trimmed) ? trimmed : null;
    }
    if (trimmed.startsWith("/")) {
      const joined = this.ids.absolute(trimmed);
      return isValidHttpUrl(joined) ? joined : null;
    }
    return null;
  }
}
