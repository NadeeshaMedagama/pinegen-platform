import React, { cache, Suspense } from "react";
import { Metadata, ResolvingMetadata } from "next";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import BlogPostClient from "../common/BlogPostClient";
import ResourcesLoadingSkeleton from "../ResourcesLoadingSkeleton";
import ResourcesPageClient from "../ResourcesPageClient";
import PageSchema from "@/app/components/seo/PageSchema";
import { serverLogger } from "@/lib/serverLogger";
import { deepSerialize, validateSerializable } from "@/lib/deepSerialize";
import redirectsConfig from "@/config/redirects.json";
import getConfig from "@/app/utils/config";
import { RESOURCE_SECTIONS, type ResourceSectionId } from "@/app/lib/resourceSections";
import { getSectionIdFromPostAttributes } from "@/app/lib/resourceRouting";
import { toCollectionPostSummaries } from "@/app/lib/resourceCollection";
import { fetchResourcesFirstPage } from "@/app/lib/resourceCollection.server";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import {
  buildResourcePostMetadata,
  buildResourceSectionMetadata,
  resolveResourceCoverImage,
} from "@/app/lib/resourceMetadata";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";
import { fetchStrapiJson, isStrapiUnavailableError } from "@/app/lib/strapiAvailability";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
};

function toSafePathSegment(value: string): string {
  const raw = String(value || "").trim();
  try {
    return encodeURIComponent(decodeURIComponent(raw));
  } catch {
    return encodeURIComponent(raw);
  }
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  let resolvedParams: { slug: string } | null = null;
  try {
    await parent;
    resolvedParams = await params;
    if (!resolvedParams?.slug || resolvedParams.slug === "null") {
      return {
        title: "Blog Not Found",
        description: "No slug provided",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const matchedSection = RESOURCE_SECTIONS.find(
      (section) => section.id === resolvedParams?.slug,
    );
    if (matchedSection) {
      const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
      return buildResourceSectionMetadata({
        baseUrl,
        sectionId: matchedSection.id,
        sectionTitle: matchedSection.title,
        sectionDescription: matchedSection.description,
        metaTitle: matchedSection.metaTitle,
        metaDescription: matchedSection.metaDescription,
      });
    }

    const result = await getPost(resolvedParams.slug);

    // If it's a redirect, return metadata that will be handled by the redirect
    if (result && result.redirectTo) {
      return {
        title: "Redirecting...",
        description: "Redirecting to the correct blog post",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const post = result?.post;
    if (!post || !post.attributes?.slug) {
      return {
        title: "Blog Not Found",
        description: "No post found",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
    const sectionId = getSectionIdFromPostAttributes(post.attributes);
    if (!sectionId) {
      return {
        title: "Resource Not Found",
        description: "No post found",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const slugLower = String(
      post.attributes.slug || resolvedParams.slug,
    ).toLowerCase();
    const coverImage = resolveResourceCoverImage(
      post.attributes,
      getConfig().STRAPI_URL,
    );
    return mergeRouteSeoOntoMetadata(
      `/resources/${sectionId}/${slugLower}`,
      buildResourcePostMetadata({
        baseUrl,
        sectionId,
        fallbackSlug: slugLower,
        imageUrl: coverImage?.url,
        imageWidth: coverImage?.width,
        imageHeight: coverImage?.height,
        attributes: post.attributes || {},
      }),
    );
  } catch (e) {
    // Strapi down: never send noindex metadata for a post that may exist (HTTP 500 instead).
    if (isStrapiUnavailableError(e)) throw e;
    await serverLogger.error("Metadata generation error for blog post", e, {
      slug: resolvedParams?.slug || "unknown",
    });
    return {
      title:
        "PineGen AI Blog | Generate Pine Script for TradingView Instantly with AI",
      description:
        "PineGen AI is the best Pine Script code generator for TradingView. Instantly create, refine, and backtest AI-powered trading strategies and indicators - no coding required.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }
}

async function fetchPostBySlug(endpoint: string, slug: string) {
  const strapiUrl = getConfig().STRAPI_URL;
  if (!strapiUrl) {
    await serverLogger.warn("STRAPI_URL is not defined for blog post fetch", {
      endpoint,
      slug,
    });
    return null;
  }

  // Step 1: case-insensitive exact match
  const normalizedSlug = slug.trim();
  try {
    const eqiUrl = `${strapiUrl}/api/${endpoint}?filters[slug][$eqi]=${encodeURIComponent(normalizedSlug)}&populate=*`;
    const json = (await fetchStrapiJson(eqiUrl, { next: { revalidate: 300 } })) as {
      data?: any[];
    } | null;
    const post = json?.data?.[0] || null;
    if (post) {
      await serverLogger.info("Blog post found via $eqi", {
        endpoint,
        slug: normalizedSlug,
        postId: post.id,
      });
      return normalizePostData(post);
    }
  } catch (e) {
    if (!isStrapiUnavailableError(e)) throw e;
    // The $containsi lookup below also finds exact matches, so it decides.
    await serverLogger.debug("Blog post $eqi fetch failed", {
      endpoint,
      slug: normalizedSlug,
      error: e.message,
    });
  }

  // Step 2: $containsi fallback for trailing whitespace in DB.
  // Throws StrapiUnavailableError when Strapi can't answer: the post may exist (never a 404).
  const containsUrl = `${strapiUrl}/api/${endpoint}?filters[slug][$containsi]=${encodeURIComponent(normalizedSlug)}&populate=*`;
  const json = (await fetchStrapiJson(containsUrl, { next: { revalidate: 300 } })) as {
    data?: any[];
  } | null;
  const items: any[] = Array.isArray(json?.data) ? json.data : [];
  for (const item of items) {
    const storedSlug = String(item?.attributes?.slug || item?.slug || "")
      .trim()
      .toLowerCase();
    if (storedSlug === normalizedSlug.toLowerCase()) {
      await serverLogger.info(
        "Blog post found via $containsi (trailing whitespace in DB)",
        { endpoint, slug: normalizedSlug, postId: item.id },
      );
      return normalizePostData(item);
    }
  }

  return null;
}

function normalizePostData(post: any) {
  if (!post) return null;

  try {
    const serializedPost = deepSerialize(post);
    if (!serializedPost || typeof serializedPost !== "object") return null;

    let normalized: any;

    if (
      serializedPost.attributes &&
      typeof serializedPost.attributes === "object"
    ) {
      const normalizedAttrs = deepSerialize(serializedPost.attributes);
      normalizedAttrs.slug = normalizedAttrs.slug || "";
      normalizedAttrs.title = normalizedAttrs.title || "";
      const pubDate = getPostPublishDate(normalizedAttrs) ?? "";
      const modDate = getPostModifiedDate(normalizedAttrs);
      normalizedAttrs.publishedAt = pubDate;
      normalizedAttrs.createdAt =
        typeof normalizedAttrs.createdAt === "string" &&
        normalizedAttrs.createdAt.trim()
          ? normalizedAttrs.createdAt.trim()
          : "";
      normalizedAttrs.updatedAt = modDate ?? "";

      normalized = JSON.parse(
        JSON.stringify({
          id: serializedPost.id || serializedPost.documentId || null,
          attributes: normalizedAttrs,
        }),
      );
    } else {
      const attributes: any = {};

      for (const key in serializedPost) {
        if (Object.prototype.hasOwnProperty.call(serializedPost, key)) {
          if (
            key !== "id" &&
            key !== "documentId" &&
            key !== "createdAt" &&
            key !== "updatedAt" &&
            key !== "publishedAt"
          ) {
            attributes[key] = serializedPost[key];
          }
        }
      }

      attributes.slug = attributes.slug || "";
      attributes.title = attributes.title || "";
      const pubDate = getPostPublishDate(serializedPost) ?? "";
      const modDate = getPostModifiedDate(serializedPost);
      attributes.publishedAt = pubDate;
      attributes.createdAt =
        typeof serializedPost.createdAt === "string" &&
        serializedPost.createdAt.trim()
          ? serializedPost.createdAt.trim()
          : "";
      attributes.updatedAt = modDate ?? "";

      normalized = JSON.parse(
        JSON.stringify({
          id: serializedPost.id || serializedPost.documentId || null,
          attributes: deepSerialize(attributes),
        }),
      );
    }

    return deepSerialize(normalized);
  } catch (error) {
    console.error("[normalizePostData] Serialization error:", error);
    return null;
  }
}

function normalizeSlugForRedirectMatch(value: string): string {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\r\n/g, "")
    .replace(/\n/g, "")
    .replace(/\r/g, "");
}

type BlogRedirectRow = {
  oldSlug?: string;
  newSlug?: string;
  newCategory?: string;
};

function getPermanentRedirectTarget(
  slug: string,
): { newSlug: string; newCategory?: string } | null {
  const allRedirects = [
    ...((redirectsConfig.blogRedirects || []) as BlogRedirectRow[]),
  ];
  const normalizedSlug = normalizeSlugForRedirectMatch(slug);
  for (const row of allRedirects) {
    const normalizedOld = normalizeSlugForRedirectMatch(row.oldSlug || "");
    if (normalizedOld === normalizedSlug) {
      return {
        newSlug: String(row.newSlug || "").trim(),
        newCategory: row.newCategory?.trim() || undefined,
      };
    }
  }

  return null;
}

const getPost = cache(
  async (
    slug: string,
  ): Promise<{
    post: any;
    redirectTo?: string;
    isPermanent?: boolean;
  } | null> => {
    const permanentTarget = getPermanentRedirectTarget(slug);
    if (permanentTarget?.newSlug) {
      const normalizedSlug = normalizeSlugForRedirectMatch(slug);
      const normalizedRedirect = normalizeSlugForRedirectMatch(
        permanentTarget.newSlug,
      );

      if (
        normalizedSlug === normalizedRedirect &&
        !permanentTarget.newCategory
      ) {
        await serverLogger.warn(
          "Prevented redirect loop in page-level redirect check",
          {
            slug,
            permanentRedirect: permanentTarget.newSlug,
          },
        );
      } else {
        await serverLogger.info(
          "Found permanent redirect from redirects.json",
          {
            oldSlug: slug,
            newSlug: permanentTarget.newSlug,
            newCategory: permanentTarget.newCategory,
          },
        );
        const safeRedirectSlug = toSafePathSegment(permanentTarget.newSlug);
        const dest = permanentTarget.newCategory
          ? `/resources/${toSafePathSegment(permanentTarget.newCategory)}/${safeRedirectSlug}`
          : `/resources/${safeRedirectSlug}`;
        return {
          post: null,
          redirectTo: dest,
          isPermanent: true,
        };
      }
    }

    // null = Strapi has no such post (404); throws StrapiUnavailableError when Strapi can't be
    // reached, so the page answers a temporary HTTP 500 instead of a 404 for a real post.
    let unavailable: unknown = null;
    for (const endpoint of ["pine-script-ais", "pine-script-ai-hot-blogs"]) {
      try {
        const exactMatch = await fetchPostBySlug(endpoint, slug);
        if (exactMatch) {
          return { post: exactMatch };
        }
      } catch (error) {
        if (!isStrapiUnavailableError(error)) throw error;
        unavailable = unavailable ?? error;
      }
    }
    if (unavailable) throw unavailable;

    return null;
  },
);

export default async function BlogPost({ params }: Props) {
  const resolvedParams = await params;

  if (!resolvedParams?.slug || resolvedParams.slug === "null") {
    await serverLogger.warn(
      "Blog post page accessed with invalid slug - returning 404",
      {
        slug: resolvedParams?.slug,
      },
    );
    notFound();
  }

  // Category slug route: render server-hydrated collection page with its own canonical (S6, E3).
  const matchedSection = RESOURCE_SECTIONS.find(
    (section) => section.id === resolvedParams.slug,
  );
  if (matchedSection) {
    const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
    const strapiUrl = getConfig().STRAPI_URL;
    const initialData = await fetchResourcesFirstPage({
      strapiUrl,
      activeCategory: matchedSection.title,
    });
    const sectionMeta = buildResourceSectionMetadata({
      baseUrl,
      sectionId: matchedSection.id,
      sectionTitle: matchedSection.title,
      sectionDescription: matchedSection.description,
      metaTitle: matchedSection.metaTitle,
      metaDescription: matchedSection.metaDescription,
    });
    const platform = getSchemaPlatform();
    const canonicalUrl = platform.services.canonicalUrl.build(
      "global",
      `/resources/${matchedSection.id}`,
    );
    const posts = toCollectionPostSummaries(initialData.firstPagePosts, (path) =>
      platform.services.ids.absolute(path),
    );

    return (
      <>
        <PageSchema
          input={{
            template: "collection",
            page: {
              canonicalUrl,
              title: String(
                sectionMeta.title || `${matchedSection.title} | PineGen AI Resources`,
              ),
              description: String(
                sectionMeta.description || matchedSection.description,
              ),
              region: "global",
            },
            categoryName: matchedSection.title,
            breadcrumbLabel: matchedSection.title,
            posts,
          }}
        />
        <Suspense fallback={<ResourcesLoadingSkeleton />}>
          <ResourcesPageClient
            initialCategorySlug={matchedSection.id}
            initialData={initialData}
          />
        </Suspense>
      </>
    );
  }

  const result = await getPost(resolvedParams.slug);

  if (result && result.redirectTo) {
    const isPermanent = result.isPermanent ?? false;

    await serverLogger.info(
      `Redirecting blog post (${isPermanent ? "308 Permanent" : "307 Temporary"})`,
      {
        originalSlug: resolvedParams.slug,
        redirectTo: result.redirectTo,
        isPermanent,
      },
    );

    if (isPermanent) {
      permanentRedirect(result.redirectTo);
    } else {
      redirect(result.redirectTo);
    }
  }

  const post = result?.post || null;
  if (!post) {
    await serverLogger.info("Blog post not found - returning 404", {
      slug: resolvedParams.slug,
    });
    notFound();
  }

  const sectionId = getSectionIdFromPostAttributes(post.attributes);
  const canonicalSlug = String(post.attributes?.slug || "").toLowerCase();

  if (sectionId && canonicalSlug) {
    const canonicalPath = `/resources/${toSafePathSegment(sectionId)}/${toSafePathSegment(canonicalSlug)}`;
    await serverLogger.info(
      "Bare slug reached page.tsx without proxy canonicalization - redirecting",
      { slug: resolvedParams.slug, canonicalPath },
    );
    permanentRedirect(canonicalPath);
  }

  if (!sectionId) {
    await serverLogger.error(
      "Blog post lacks category/section ID - returning 404",
      {
        slug: resolvedParams.slug,
      },
    );
    notFound();
  }

  let finalPost: any;
  try {
    finalPost = deepSerialize(post);
    if (!finalPost) {
      notFound();
    }
  } catch (error) {
    await serverLogger.error(
      "Failed to serialize blog post for client - returning 404",
      error,
      {
        slug: resolvedParams.slug,
        postId: post?.id,
      },
    );
    notFound();
  }

  const validation = validateSerializable(finalPost);
  if (!validation.valid) {
    try {
      finalPost = JSON.parse(JSON.stringify(finalPost));
      const revalidation = validateSerializable(finalPost);
      if (!revalidation.valid) {
        notFound();
      }
    } catch {
      notFound();
    }
  }

  if (!finalPost || !finalPost.attributes || !finalPost.attributes.slug) {
    notFound();
  }

  if (Object.getPrototypeOf(finalPost) !== Object.prototype) {
    finalPost = JSON.parse(JSON.stringify(finalPost));
    if (Object.getPrototypeOf(finalPost) !== Object.prototype) {
      notFound();
    }
  }

  let safePost: any;
  try {
    safePost = JSON.parse(
      JSON.stringify(finalPost, (_key, value) => {
        if (value instanceof Date) return value.toISOString();
        if (typeof value === "bigint") return String(value);
        if (typeof value === "symbol" || typeof value === "function")
          return undefined;
        return value;
      }),
    );

    if (Object.getPrototypeOf(safePost) !== Object.prototype) {
      safePost = JSON.parse(JSON.stringify(safePost));
    }
  } catch {
    notFound();
  }

  const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const normalizedSlug =
    canonicalSlug || String(safePost.attributes?.slug || resolvedParams.slug).toLowerCase();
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
      categoryId: sectionId as ResourceSectionId,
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
