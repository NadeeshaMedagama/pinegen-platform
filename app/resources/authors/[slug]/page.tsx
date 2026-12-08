import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import AuthorPageView from "@/app/resources/authors/components/AuthorPage";
import PageSchema from "@/app/components/seo/PageSchema";
import {
  AUTHOR_NOT_FOUND_METADATA,
  buildAuthorDescription,
  buildAuthorPageMetadata,
  fetchAuthorResourcePosts,
  resolveAuthorBySlug,
  type AuthorProfile,
  type FetchAuthorResourcePostsResult,
} from "@/app/resources/authors/lib/authors";
import {
  StrapiUnavailableError,
  isStrapiUnavailableError,
} from "@/app/lib/strapiAvailability";
import {
  fetchPopularResourcePosts,
  type ResourceBlogPost,
} from "@/app/lib/resourcePosts";
import {
  getAuthorPagePath,
  getResourceItemUrlFromPost,
} from "@/app/lib/resourceRouting";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";
import { isConfiguredOrganizationAuthorSlug } from "@/lib/schema/config/organization";
import getConfig from "@/app/utils/config";

type Props = {
  params: Promise<{ slug: string }>;
};

const AUTHOR_POSTS_PAGE_SIZE = 12;

const EMPTY_AUTHOR_POSTS: FetchAuthorResourcePostsResult = {
  posts: [],
  popularPosts: [],
  pagination: { page: 1, pageSize: AUTHOR_POSTS_PAGE_SIZE, total: 0, pageCount: 1 },
};

/** The author's posts that the page lists and the schema ItemList prints (title + path). */
function authorPostsForSchema(
  posts: readonly ResourceBlogPost[],
): Array<{ title: string; path: string }> {
  return posts.flatMap((post) => {
    const title = String(post.attributes?.title ?? "").trim();
    const path = getResourceItemUrlFromPost(post);
    return title && path ? [{ title, path }] : [];
  });
}

/**
 * The author and their first page of posts for this request. React `cache` makes
 * generateMetadata and the page share ONE lookup, so `robots` (0 posts → noindex, spec Q2) and
 * the page schema always agree.
 * - `author: null` → Strapi has no such author → 404.
 * - throws StrapiUnavailableError when Strapi can't be reached → temporary HTTP 500, never a
 *   404 or a wrong noindex for an author that exists.
 */
const loadAuthorPage = cache(
  async (
    slug: string,
  ): Promise<{ author: AuthorProfile | null; postsData: FetchAuthorResourcePostsResult }> => {
    const strapiUrl = getConfig().STRAPI_URL;
    const author = await resolveAuthorBySlug(strapiUrl, slug, {
      throwOnUnavailable: true,
    });
    if (!author || !strapiUrl) {
      return { author, postsData: EMPTY_AUTHOR_POSTS };
    }
    try {
      const postsData = await fetchAuthorResourcePosts({
        strapiUrl,
        authorSlug: author.slug,
        page: 1,
        pageSize: AUTHOR_POSTS_PAGE_SIZE,
      });
      return { author, postsData };
    } catch (error) {
      if (isStrapiUnavailableError(error)) throw error;
      throw new StrapiUnavailableError(
        `author posts (${error instanceof Error ? error.message : String(error)})`,
        { cause: error },
      );
    }
  },
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const { slug } = await params;
    if (!slug?.trim()) return AUTHOR_NOT_FOUND_METADATA;

    const baseUrl = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
    const { author, postsData } = await loadAuthorPage(slug);
    if (!author) return AUTHOR_NOT_FOUND_METADATA;

    const fallback = buildAuthorPageMetadata({
      baseUrl,
      slug,
      author,
      hasPosts: authorPostsForSchema(postsData.posts).length > 0,
    });
    return mergeRouteSeoOntoMetadata(getAuthorPagePath(slug), fallback);
  } catch (error) {
    // Strapi down: never send "not found" + noindex for an author that may exist (HTTP 500 instead).
    if (isStrapiUnavailableError(error)) throw error;
    return AUTHOR_NOT_FOUND_METADATA;
  }
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;

  if (!slug?.trim()) {
    notFound();
  }

  const strapiUrl = getConfig().STRAPI_URL;

  // Efficiently fetch a small subset of popular posts across endpoints
  const popularBlogsPosts = strapiUrl
    ? await fetchPopularResourcePosts(strapiUrl)
    : [];

  // Author + first page of posts (same lookup as generateMetadata). A missing author → notFound()
  // with zero page schema; Strapi unreachable → StrapiUnavailableError → temporary HTTP 500.
  const { author, postsData: initialPostsData } = await loadAuthorPage(slug);

  if (!author) {
    notFound();
  }

  const authorPath = getAuthorPagePath(author.slug);
  const seo = await resolveRouteSeoText(authorPath, {
    title: `${author.name} | PineGen AI Resources`,
    description: buildAuthorDescription(author),
  });

  const platform = getSchemaPlatform();
  const canonicalUrl = platform.services.canonicalUrl.build(
    "global",
    authorPath,
  );
  const schemaPosts = authorPostsForSchema(initialPostsData.posts).map(
    ({ title, path }) => ({
      title,
      url: platform.services.ids.absolute(path),
    }),
  );

  // Same rule and same data as generateMetadata's robots (spec Q2): 0 posts → noindex.
  const hasPosts = schemaPosts.length > 0;
  const resolvedAuthorType =
    author.type ??
    (isConfiguredOrganizationAuthorSlug(author.slug)
      ? "Organization"
      : "Person");

  return (
    <>
      <PageSchema
        input={{
          template: "author",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region: "global",
            robots: hasPosts
              ? { index: true, follow: true }
              : { index: false, follow: true },
            dateCreated: author.createdAt,
            dateModified: author.updatedAt,
            ogImage: author.image
              ? {
                  url: author.image,
                  ...(author.imageWidth && author.imageHeight
                    ? { width: author.imageWidth, height: author.imageHeight }
                    : {}),
                }
              : undefined,
          },
          author: {
            slug: author.slug,
            type: resolvedAuthorType,
            name: author.name,
            pageUrl: canonicalUrl,
            bio: author.bio.trim() || undefined,
            image: author.image,
            sameAs: author.sameAs,
            jobTitle: author.jobTitle,
            dateCreated: author.createdAt,
            dateModified: author.updatedAt,
          },
          posts: schemaPosts,
        }}
      />
      <Suspense fallback={<div className="min-h-screen bg-[#191919]" />}>
        <AuthorPageView
          authorSlug={slug}
          popularBlogsPosts={popularBlogsPosts}
          author={author}
          initialPostsData={initialPostsData}
        />
      </Suspense>
    </>
  );
}
