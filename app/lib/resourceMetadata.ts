import { Metadata } from "next";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import {
  resolveAuthorsForMeta,
  type PostAttributesWithAuthors,
} from "@/app/resources/authors/lib/authors";
import {
  toAbsoluteStrapiMediaImage,
  type ResolvedStrapiMediaImage,
} from "@/lib/schema/services/ImageService";

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

function truncate(value: string, max = 160): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}...`;
}

function normalizeTitle(value: unknown, fallback: string): string {
  const title = cleanText(value);
  return title || fallback;
}

function normalizeDescription(value: unknown, fallback: string): string {
  const description = cleanText(value);
  return truncate(description || fallback);
}

/**
 * Resolve an absolute cover image URL and real Strapi dimensions (`desktopView` -> `phoneView`
 * -> `image1`) using the shared `toAbsoluteStrapiMediaImage` helper (spec: E4 · S8).
 * Returns `undefined` rather than a relative `/uploads/...` path or `/placeholder-image.jpg`.
 */
export function resolveResourceCoverImage(
  attributes: Record<string, unknown> | null | undefined,
  strapiBaseUrl?: string,
): ResolvedStrapiMediaImage | undefined {
  if (!attributes || typeof attributes !== "object") return undefined;
  const candidates = [
    attributes.desktopView,
    attributes.phoneView,
    attributes.image1,
  ];
  for (const candidate of candidates) {
    const resolved = toAbsoluteStrapiMediaImage(candidate, strapiBaseUrl);
    if (resolved) return resolved;
  }
  return undefined;
}

/**
 * Resolve an absolute cover image URL for a Strapi resource post (`desktopView` -> `phoneView`
 * -> `image1`) using the shared `resolveResourceCoverImage` helper (spec: E4 · S8).
 */
export function resolveResourceCoverImageUrl(
  attributes: Record<string, unknown> | null | undefined,
  strapiBaseUrl?: string,
): string | undefined {
  return resolveResourceCoverImage(attributes, strapiBaseUrl)?.url;
}

export function buildResourceSectionMetadata(params: {
  baseUrl: string;
  sectionId: string;
  sectionTitle: string;
  sectionDescription: string;
  metaTitle?: string;
  metaDescription?: string;
}): Metadata {
  const title = normalizeTitle(
    params.metaTitle,
    `${params.sectionTitle} | PineGen AI Resources`,
  );
  const description = normalizeDescription(
    params.metaDescription ?? params.sectionDescription,
    "Explore Pine Script guides, workflows, and examples from PineGen AI resources.",
  );
  const canonicalUrl = `${params.baseUrl}/resources/${params.sectionId}`;

  return withDefaultSocialImages(
    {
      title,
      description,
      alternates: {
        canonical: canonicalUrl,
      },
      robots: {
        index: true,
        follow: true,
      },
      openGraph: {
        url: canonicalUrl,
        type: "website",
        title,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    },
    { origin: params.baseUrl, alt: title },
  );
}

export function buildResourcePostMetadata(params: {
  baseUrl: string;
  sectionId: string;
  fallbackSlug: string;
  imageUrl?: string | null;
  imageWidth?: number;
  imageHeight?: number;
  attributes: {
    slug?: string | null;
    title?: string | null;
    metatitle?: string | null;
    metadescription?: string | null;
    metakeyword?: string | null;
    metaauthor?: string | null;
    metaauthors?: Array<{ name?: string | null; slug?: string | null }>;
    authors?: unknown;
    summaryBox?: string | null;
    summeryBox?: string | null;
    summary?: string | null;
    description?: string | null;
  };
}): Metadata {
  const canonicalSlug = cleanText(
    params.attributes.slug || params.fallbackSlug,
  ).toLowerCase();
  const canonicalUrl = `${params.baseUrl}/resources/${params.sectionId}/${canonicalSlug}`;

  const title = normalizeTitle(
    params.attributes.metatitle,
    normalizeTitle(params.attributes.title, "PineGen AI Resource"),
  );
  const description = normalizeDescription(
    params.attributes.metadescription,
    normalizeDescription(
      params.attributes.summaryBox ||
        params.attributes.summeryBox ||
        params.attributes.summary ||
        params.attributes.description,
      "Read this PineGen AI resource for practical Pine Script strategy and workflow guidance.",
    ),
  );
  const keywords = cleanText(params.attributes.metakeyword);
  const authors = resolveAuthorsForMeta(
    params.attributes as PostAttributesWithAuthors,
  );
  const safeImageUrl =
    typeof params.imageUrl === "string" && /^https?:\/\//i.test(params.imageUrl.trim())
      ? params.imageUrl.trim()
      : undefined;

  return withDefaultSocialImages(
    {
      title,
      description,
      keywords: keywords || undefined,
      authors:
        authors.length > 0
          ? authors.map((author) => ({ name: author.name }))
          : undefined,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        url: canonicalUrl,
        type: "article",
        title,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    },
    {
      origin: params.baseUrl,
      imageUrl: safeImageUrl,
      width: params.imageWidth,
      height: params.imageHeight,
      alt: title,
    },
  );
}
