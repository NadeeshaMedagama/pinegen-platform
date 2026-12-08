import React, { cache } from "react";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import getConfig from "@/app/utils/config";
import { RESOURCE_SECTIONS, type ResourceSectionId } from "@/app/lib/resourceSections";
import BlogPostClient from "../../common/BlogPostClient";
import PageSchema from "@/app/components/seo/PageSchema";
import { deepSerialize, validateSerializable } from "@/lib/deepSerialize";
import {
  buildResourcePostMetadata,
  resolveResourceCoverImage,
} from "@/app/lib/resourceMetadata";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSectionIdFromPostAttributes } from "@/app/lib/resourceRouting";
import { fetchStrapiJson, isStrapiUnavailableError } from "@/app/lib/strapiAvailability";
import { getSchemaPlatform } from "@/lib/schema";

type Props = {
  params: Promise<{ slug: string; postSlug: string }>;
};

function toSafePathSegment(value: string): string {
  const raw = String(value || "").trim();
  try {
    return encodeURIComponent(decodeURIComponent(raw));
  } catch {
    return encodeURIComponent(raw);
  }
}

function decodeSegmentPreservingCase(value: string): string {
  const raw = String(value || "").trim();
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw;
  }
}

function normalizeComparableSegment(value: string): string {
  return decodeSegmentPreservingCase(value).toLowerCase();
}

function normalizePostData(post: any) {
  if (!post) return null;
  const id = post.id ?? post.documentId ?? null;
  const attrs = { ...(post.attributes ?? post) };

  attrs.slug = attrs.slug || "";
  attrs.title = attrs.title || "";
  const pubDate = getPostPublishDate(attrs) ?? "";
  const modDate = getPostModifiedDate(attrs);
  attrs.publishedAt = pubDate;
  attrs.createdAt =
    typeof attrs.createdAt === "string" && attrs.createdAt.trim()
      ? attrs.createdAt.trim()
      : "";
  attrs.updatedAt = modDate ?? "";

  return { id, attributes: attrs };
}

/**
 * Finds a post in one Strapi endpoint: exact slug ($eqi) first, then the $containsi fallback
 * (slugs stored with stray whitespace). Returns null only when Strapi answered and has no such
 * post; throws StrapiUnavailableError when the deciding $containsi lookup could not be made.
 */
async function fetchPostBySlug(endpoint: string, slug: string) {
  const strapiUrl = getConfig().STRAPI_URL;
  if (!strapiUrl) return null;

  const normalizedSlug = slug.trim();

  try {
    const eqiUrl = `${strapiUrl}/api/${endpoint}?filters[slug][$eqi]=${encodeURIComponent(normalizedSlug)}&populate=*`;
    const json = (await fetchStrapiJson(eqiUrl, { next: { revalidate: 300 } })) as {
      data?: unknown[];
    } | null;
    const post = json?.data?.[0] || null;
    if (post) return normalizePostData(post);
  } catch (error) {
    if (!isStrapiUnavailableError(error)) throw error;
    // The $containsi lookup below also finds exact matches, so it decides.
  }

  // Throws StrapiUnavailableError when Strapi can't answer: the post may exist (never a 404).
  const containsUrl = `${strapiUrl}/api/${endpoint}?filters[slug][$containsi]=${encodeURIComponent(normalizedSlug)}&populate=*`;
  const json = (await fetchStrapiJson(containsUrl, { next: { revalidate: 300 } })) as {
    data?: unknown[];
  } | null;
  const items: any[] = Array.isArray(json?.data) ? json.data : [];
  for (const item of items) {
    const storedSlug = String(item?.attributes?.slug || item?.slug || "")
      .trim()
      .toLowerCase();
    if (storedSlug === normalizedSlug.toLowerCase()) {
      return normalizePostData(item);
    }
  }

  return null;
}

/**
 * The post for this request (memoised, so metadata and page share one lookup).
 * null = Strapi has no such post (404); throws StrapiUnavailableError when Strapi can't be
 * reached, so the page answers a temporary HTTP 500 instead of a 404 for a real post.
 */
const fetchResourcePost = cache(async (slug: string) => {
  const endpoints = ["pine-script-ais", "pine-script-ai-hot-blogs"];
  let unavailable: unknown = null;
  for (const endpoint of endpoints) {
    try {
      const post = await fetchPostBySlug(endpoint, slug);
      if (post) return post;
    } catch (error) {
      if (!isStrapiUnavailableError(error)) throw error;
      unavailable = unavailable ?? error;
    }
  }
  if (unavailable) throw unavailable;
  return null;
});

function safeSerializePost(post: any) {
  let deep = deepSerialize(post);
  if (!deep) return null;

  const validation = validateSerializable(deep);
  if (!validation.valid) {
    deep = JSON.parse(JSON.stringify(deep));
  }

  if (!deep?.attributes?.slug) return null;
  return deep;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const resolvedParams = await params;
    const categorySlug = resolvedParams?.slug;
    const postSlug = resolvedParams?.postSlug;

    const section = RESOURCE_SECTIONS.find((s) => s.id === categorySlug);
    if (!section || !postSlug) {
      return {
        title: "Resource Not Found",
        description: "",
        robots: { index: false, follow: false },
      };
    }

    const post = await fetchResourcePost(postSlug);
    if (!post) {
      return {
        title: "Resource Not Found",
        description: "",
        robots: { index: false, follow: false },
      };
    }

    const canonicalSectionId = getSectionIdFromPostAttributes(post.attributes);
    if (!canonicalSectionId) {
      return {
        title: "Resource Not Found",
        description: "",
        robots: { index: false, follow: false },
      };
    }

    const canonicalSlug = normalizeComparableSegment(
      String(post.attributes.slug || postSlug),
    );
    const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
    const coverImage = resolveResourceCoverImage(
      post.attributes,
      getConfig().STRAPI_URL,
    );

    return mergeRouteSeoOntoMetadata(
      `/resources/${canonicalSectionId}/${canonicalSlug}`,
      buildResourcePostMetadata({
        baseUrl,
        sectionId: canonicalSectionId,
        fallbackSlug: canonicalSlug,
        imageUrl: coverImage?.url,
        imageWidth: coverImage?.width,
        imageHeight: coverImage?.height,
        attributes: post.attributes || {},
      }),
    );
  } catch (error) {
    // Strapi down: never send "not found" + noindex for a post that may exist (HTTP 500 instead).
    if (isStrapiUnavailableError(error)) throw error;
    return {
      title: "Resource Not Found",
      description: "",
      robots: { index: false, follow: false },
    };
  }
}

export default async function CategoryResourcePost({ params }: Props) {
  const resolvedParams = await params;
  const categorySlug = resolvedParams?.slug;
  const postSlug = resolvedParams?.postSlug;

  const section = RESOURCE_SECTIONS.find((s) => s.id === categorySlug);
  if (!section || !postSlug) notFound();

  const post = await fetchResourcePost(postSlug);
  if (!post) notFound();

  const canonicalSectionId = getSectionIdFromPostAttributes(post.attributes);
  const canonicalCategoryNormalized = normalizeComparableSegment(
    String(canonicalSectionId || ""),
  );
  if (!canonicalCategoryNormalized) notFound();

  const requestedCategoryRaw = decodeSegmentPreservingCase(
    String(categorySlug || ""),
  );
  const canonicalSlug = normalizeComparableSegment(
    String(post.attributes?.slug || postSlug),
  );
  const requestedSlugRaw = decodeSegmentPreservingCase(String(postSlug));

  if (
    canonicalSlug &&
    (canonicalCategoryNormalized !== requestedCategoryRaw ||
      canonicalSlug !== requestedSlugRaw)
  ) {
    const safeCategory = toSafePathSegment(canonicalCategoryNormalized);
    const safeSlug = toSafePathSegment(canonicalSlug);
    permanentRedirect(`/resources/${safeCategory}/${safeSlug}`);
  }

  const safePost = safeSerializePost(post);
  if (!safePost) notFound();

  const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const sectionId = canonicalCategoryNormalized as ResourceSectionId;
  const normalizedSlug = canonicalSlug || String(postSlug);
  const routePath = `/resources/${toSafePathSegment(sectionId)}/${toSafePathSegment(normalizedSlug)}`;

  const platform = getSchemaPlatform();
  const metadataFallback = buildResourcePostMetadata({
    baseUrl,
    sectionId,
    fallbackSlug: normalizedSlug,
    attributes: safePost.attributes || {},
  });

  const [articleContent, seo] = await Promise.all([
    platform.services.content.toBlogPostContent(safePost, {
      categoryId: sectionId,
    }),
    resolveRouteSeoText(routePath, {
      title: String(metadataFallback.title || safePost.attributes?.title || "PineGen AI Resource"),
      description: String(
        metadataFallback.description ||
          "Read this PineGen AI resource for practical Pine Script strategy and workflow guidance.",
      ),
    }),
  ]);

  const canonicalUrl = platform.services.canonicalUrl.build("global", routePath);

  return (
    <>
      {articleContent ? (
        <PageSchema
          input={{
            template: "article",
            variant: "blogPost",
            page: {
              canonicalUrl,
              title: seo.title,
              description: seo.description,
              region: "global",
              dateModified: articleContent.dateModified,
              ogImage: articleContent.image
                ? {
                    url: articleContent.image,
                    ...(articleContent.imageWidth && articleContent.imageHeight
                      ? {
                          width: articleContent.imageWidth,
                          height: articleContent.imageHeight,
                        }
                      : {}),
                  }
                : undefined,
            },
            headline: articleContent.headline,
            articleDescription: articleContent.description,
            image: articleContent.image,
            datePublished: articleContent.datePublished,
            dateModified: articleContent.dateModified,
            author: articleContent.author,
            categoryName: articleContent.articleSection,
            categoryUrl: articleContent.categoryPageUrl,
            articleSection: articleContent.articleSection,
            faq:
              articleContent.faqItems && articleContent.faqItems.length > 0
                ? {
                    set: "post",
                    items: articleContent.faqItems,
                    servedLocale: "en",
                    ownsFaq: true,
                  }
                : undefined,
          }}
        />
      ) : null}
      <BlogPostClient post={safePost} />
    </>
  );
}
