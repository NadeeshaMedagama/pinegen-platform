import { cache } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import getConfig from "@/app/utils/config";
import {
  LEARN_IN_DEPTH_SECTIONS,
  type LearnInDepthSectionConfig,
} from "@/app/lib/LearnInDepth";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import { resolveResourceCoverImage } from "@/app/lib/resourceMetadata";
import { ROUTES } from "@/lib/routes";
import { deepSerialize, validateSerializable } from "@/lib/deepSerialize";
import PageSchema from "@/app/components/seo/PageSchema";
import { getSchemaPlatform } from "@/lib/schema";
import LearnInDepthArticleClient from "../components/LearnInDepthArticleClient";
import {
  fetchLearnInDepthBySection,
  type LearnInDepthStrapiEntry,
} from "../lib/fetchLearnInDepthBySection";
import { buildLanguageAlternates } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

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

function firstMarkdownImageUrl(markdown: string): string | undefined {
  const m = /!\[[^\]]*\]\(([^)]+)\)/.exec(markdown || "");
  const url = m?.[1]?.trim();
  if (!url || !/^https?:\/\//i.test(url)) return undefined;
  return url;
}

function buildOgImage(
  attrs: Record<string, unknown>,
  strapiBase: string,
  bodyMarkdown: string,
): { url: string; width?: number; height?: number } | undefined {
  const cover = resolveResourceCoverImage(attrs, strapiBase);
  if (cover) return cover;
  const fallbackUrl = firstMarkdownImageUrl(bodyMarkdown);
  return fallbackUrl ? { url: fallbackUrl } : undefined;
}

function pickNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const t = value.trim();
  return t.length > 0 ? t : undefined;
}

/** Prefer Strapi SEO fields (same pattern as `app/resources/[slug]/page.tsx`), then section config. */
function resolveLearnInDepthMetaTitle(
  attrs: Record<string, unknown>,
  section: LearnInDepthSectionConfig,
): string {
  return (
    pickNonEmptyString(attrs.metatitle) ||
    pickNonEmptyString(attrs.metaTitle) ||
    pickNonEmptyString(attrs.title) ||
    section.metaTitle ||
    section.title
  );
}

function resolveLearnInDepthMetaDescription(
  attrs: Record<string, unknown>,
  section: LearnInDepthSectionConfig,
): string {
  return (
    pickNonEmptyString(attrs.metadescription) ||
    pickNonEmptyString(attrs.metaDescription) ||
    pickNonEmptyString(attrs.summaryBox) ||
    pickNonEmptyString(attrs.summeryBox) ||
    pickNonEmptyString(attrs.summary) ||
    pickNonEmptyString(attrs.description) ||
    section.metaDescription ||
    section.description ||
    ""
  );
}

const loadSectionPage = cache(
  async (
    slugParam: string,
  ): Promise<{
    section: LearnInDepthSectionConfig | undefined;
    entry: LearnInDepthStrapiEntry | null;
  }> => {
    const requested = normalizeComparableSegment(slugParam);
    const section = LEARN_IN_DEPTH_SECTIONS.find(
      (s) => normalizeComparableSegment(s.id) === requested,
    );
    if (!section) {
      return { section: undefined, entry: null };
    }
    // Strapi down → throws StrapiUnavailableError → temporary HTTP 500, never a 404 for a real guide.
    const entry = await fetchLearnInDepthBySection(section.id, {
      throwOnUnavailable: true,
    });
    return { section, entry };
  },
);

function safeSerializeEntry(entry: LearnInDepthStrapiEntry) {
  const wrapped = {
    id: entry.id,
    attributes: {
      ...entry.attributes,
      slug: String(entry.attributes.slug ?? "").trim(),
    },
  };
  let deep = deepSerialize(wrapped);
  if (!deep) return null;
  const validation = validateSerializable(deep);
  if (!validation.valid) {
    deep = JSON.parse(JSON.stringify(wrapped));
  }
  return deep as { id: string | number; attributes: Record<string, unknown> };
}

export async function generateStaticParams() {
  return LEARN_IN_DEPTH_SECTIONS.filter((s) => s.contentReady).map((s) => ({
    slug: s.id,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const requested = normalizeComparableSegment(slug);
  const { section, entry } = await loadSectionPage(requested);

  if (!section || !entry) {
    return {
      title: "Not found",
      description: "",
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const canonicalPath = `${ROUTES.LEARN_IN_DEPTH}/${section.id}`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  const languages = buildLanguageAlternates(canonicalPath, { origin: baseUrl });

  const attrs = entry.attributes;
  const strapiBase = getConfig().STRAPI_URL?.replace(/\/+$/, "") || "";
  const bodyParts = [
    attrs.description,
    attrs.description2,
    attrs.description3,
    attrs.description4,
    attrs.description5,
  ].filter((v): v is string => typeof v === "string");
  const bodyMarkdown = bodyParts.join("\n\n");

  const attrsRecord = attrs as Record<string, unknown>;
  const title = resolveLearnInDepthMetaTitle(attrsRecord, section);
  const description = resolveLearnInDepthMetaDescription(attrsRecord, section);
  const publishedTime = getPostPublishDate(attrsRecord);
  const modifiedTime = getPostModifiedDate(attrsRecord);

  const ogImage = buildOgImage(attrsRecord, strapiBase, bodyMarkdown);

  return withDefaultSocialImages(
    {
      title,
      description,
      robots: section.contentReady
        ? { index: true, follow: true }
        : { index: false, follow: true },
      alternates: { canonical: canonicalUrl, languages },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: "PineGen AI",
        type: "article",
        ...(publishedTime ? { publishedTime } : {}),
        ...(modifiedTime ? { modifiedTime } : {}),
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    },
    {
      origin: baseUrl,
      imageUrl: ogImage?.url,
      width: ogImage?.width,
      height: ogImage?.height,
      alt: title,
    },
  );
}

export default async function LearnInDepthSectionPage({ params }: Props) {
  const { slug } = await params;
  const requestedRaw = decodeSegmentPreservingCase(slug);
  const { section, entry } = await loadSectionPage(requestedRaw);

  if (!section) {
    notFound();
  }

  if (requestedRaw !== section.id) {
    const safe = toSafePathSegment(section.id);
    permanentRedirect(`${ROUTES.LEARN_IN_DEPTH}/${safe}`);
  }

  if (!entry) {
    notFound();
  }

  const safePost = safeSerializeEntry(entry);
  if (!safePost) {
    notFound();
  }

  const strapiBase = getConfig().STRAPI_URL?.replace(/\/+$/, "") || "";
  const attrs = safePost.attributes;
  const articlePath = `${ROUTES.LEARN_IN_DEPTH}/${section.id}`;

  const metaTitle = resolveLearnInDepthMetaTitle(attrs, section);
  const metaDescription = resolveLearnInDepthMetaDescription(attrs, section);

  const bodyParts = [
    attrs.description,
    attrs.description2,
    attrs.description3,
    attrs.description4,
    attrs.description5,
  ].filter((v): v is string => typeof v === "string");
  const bodyMarkdown = bodyParts.join("\n\n");

  const platform = getSchemaPlatform();
  const articleContent = await platform.services.content.toGuideArticleContent(
    section,
    safePost,
  );
  const canonicalUrl = platform.services.canonicalUrl.build(
    "global",
    articlePath,
  );
  const fallbackOgImage = buildOgImage(attrs, strapiBase, bodyMarkdown);
  const resolvedImage = articleContent?.image ?? fallbackOgImage?.url;
  const resolvedImageWidth = articleContent?.image
    ? articleContent.imageWidth
    : fallbackOgImage?.width;
  const resolvedImageHeight = articleContent?.image
    ? articleContent.imageHeight
    : fallbackOgImage?.height;

  return (
    <>
      {articleContent ? (
        <PageSchema
          input={{
            template: "article",
            variant: "guide",
            page: {
              canonicalUrl,
              title: metaTitle,
              description: metaDescription,
              region: "global",
              robots: section.contentReady
                ? { index: true, follow: true }
                : { index: false, follow: true },
              dateModified: articleContent.dateModified,
              ogImage: resolvedImage
                ? {
                    url: resolvedImage,
                    ...(resolvedImageWidth && resolvedImageHeight
                      ? { width: resolvedImageWidth, height: resolvedImageHeight }
                      : {}),
                  }
                : undefined,
            },
            headline: articleContent.headline,
            articleDescription: articleContent.description,
            image: resolvedImage,
            datePublished: articleContent.datePublished,
            dateModified: articleContent.dateModified,
            author: articleContent.author,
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
      <LearnInDepthArticleClient post={safePost} />
    </>
  );
}
