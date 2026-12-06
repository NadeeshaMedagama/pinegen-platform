import { getFeaturedResourceRank } from "@/app/lib/featuredResourceSlugs";
import {
  getPostModifiedDate,
  getPostPublishDate,
  getPostPublishTimestamp,
} from "@/app/lib/resourceDates";
import {
  getCategoryIdFromTitle,
  getSectionIdFromPostAttributes,
} from "@/app/lib/resourceRouting";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";

export { getPostPublishDate, getPostModifiedDate, getPostPublishTimestamp };

export const RESOURCE_POST_ENDPOINTS = [
  "pine-script-ai-hot-blogs",
  "pine-script-ais",
] as const;

/** Shape returned by Strapi for hot + regular resource articles. */
export interface ResourceBlogPost {
  id: number;
  attributes: {
    title: string;
    slug: string;
    phone?: { data: { attributes: { url: string } } };
    phoneView?: { data: { attributes: { url: string } } };
    desktopView?: { data: { attributes: { url: string } } };
    publishedAt: string;
    createdAt?: string;
    updatedAt?: string;
    category?: string | { name: string };
    Types?: string[];
    description: string;
    phoneViewAlt?: string;
    metaauthor?: string | null;
    metaauthors?: Array<{ name: string; slug: string }>;
    authors?: unknown;
  };
}

/** Category dropdown options - kept in sync with the main resources page. */
export const RESOURCE_CATEGORY_FILTERS = [
  "All",
  ...RESOURCE_SECTIONS.map((section) => section.title),
] as const;

type StrapiListResponse = {
  data?: unknown[];
  meta?: { pagination?: { pageCount?: number } };
};

export function normalizeResourcePost(post: unknown): ResourceBlogPost | null {
  if (!post || typeof post !== "object") return null;

  const record = post as Record<string, unknown>;

  if (record.attributes && typeof record.attributes === "object") {
    const attributes = record.attributes as ResourceBlogPost["attributes"];
    const pubDate = getPostPublishDate(attributes) ?? "";
    const modDate = getPostModifiedDate(attributes);
    return {
      id: Number(record.id) || 0,
      attributes: {
        ...attributes,
        slug: attributes.slug || "",
        title: attributes.title || "",
        description: attributes.description || "",
        metaauthor: attributes.metaauthor || (attributes as any).metaauthour,
        publishedAt: pubDate,
        createdAt: attributes.createdAt || undefined,
        updatedAt: modDate,
      },
    };
  }

  const { id, documentId, createdAt, updatedAt, publishedAt, ...attributes } =
    record;

  const pubDate = getPostPublishDate({ publishedAt, createdAt }) ?? "";
  const modDate = getPostModifiedDate({ updatedAt, publishedAt, createdAt });
  return {
    id: Number(id || documentId) || 0,
    attributes: {
      ...(attributes as ResourceBlogPost["attributes"]),
      slug: String(attributes.slug || ""),
      title: String(attributes.title || ""),
      description: String(attributes.description || ""),
      metaauthor: attributes.metaauthor || (attributes as any).metaauthour,
      publishedAt: pubDate,
      createdAt:
        typeof createdAt === "string" && createdAt.trim()
          ? createdAt.trim()
          : undefined,
      updatedAt: modDate,
    },
  };
}

function postMatchesCategory(
  post: ResourceBlogPost,
  categoryTitle: string,
): boolean {
  if (!categoryTitle || categoryTitle === "All") return true;

  const postSectionId = getSectionIdFromPostAttributes(post.attributes);
  if (!postSectionId) return false;

  const filterSectionId = getCategoryIdFromTitle(categoryTitle);
  return filterSectionId ? postSectionId === filterSectionId : false;
}

async function fetchPaginatedPosts(
  strapiUrl: string,
  endpoint: string,
): Promise<unknown[]> {
  const pageSize = 100;

  try {
    // Fetch the first page to get initial data and retrieve total page count
    const firstPageUrl =
      `${strapiUrl}/api/${endpoint}?populate=*&sort=createdAt:desc` +
      `&filters[publishedAt][$notNull]=true` +
      `&pagination[page]=1&pagination[pageSize]=${pageSize}`;

    const response = await fetch(firstPageUrl, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });

    if (!response.ok) return [];

    const firstPageJson = (await response.json()) as StrapiListResponse;
    const firstPageData = Array.isArray(firstPageJson.data)
      ? firstPageJson.data
      : [];

    const totalPages = firstPageJson.meta?.pagination?.pageCount ?? 1;
    // If only one page exists or first page is empty, return early
    if (totalPages <= 1 || firstPageData.length === 0) {
      return firstPageData;
    }

    const pagesToFetch = totalPages;
    const fetchPromises: Promise<unknown[]>[] = [];

    // Queue up requests for remaining pages to execute concurrently
    for (let page = 2; page <= pagesToFetch; page++) {
      const pageUrl =
        `${strapiUrl}/api/${endpoint}?populate=*&sort=createdAt:desc` +
        `&filters[publishedAt][$notNull]=true` +
        `&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;

      fetchPromises.push(
        fetch(pageUrl, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        })
          .then(async (res) => {
            if (!res.ok) return [];
            const json = (await res.json()) as StrapiListResponse;
            return Array.isArray(json.data) ? json.data : [];
          })
          .catch(() => []), // Handle individual request failure gracefully without failing the entire batch
      );
    }

    // Resolve all pages concurrently
    const remainingPagesResults = await Promise.all(fetchPromises);

    // Combine results from page 1 and the concurrent requests
    const allPosts = [...firstPageData];
    for (const pagePosts of remainingPagesResults) {
      allPosts.push(...pagePosts);
    }

    return allPosts;
  } catch (error) {
    console.error(`Error in fetchPaginatedPosts for ${endpoint}:`, error);
    return [];
  }
}

export async function fetchAllResourcePosts(
  strapiUrl: string,
): Promise<ResourceBlogPost[]> {
  if (!strapiUrl?.trim()) return [];

  const [hotPosts, regularPosts] = await Promise.all(
    RESOURCE_POST_ENDPOINTS.map((endpoint) =>
      fetchPaginatedPosts(strapiUrl, endpoint),
    ),
  );

  return [...hotPosts, ...regularPosts]
    .map(normalizeResourcePost)
    .filter((post): post is ResourceBlogPost =>
      Boolean(post?.attributes?.slug),
    );
}

export function mergeAndSortResourcePosts(
  posts: ResourceBlogPost[],
): ResourceBlogPost[] {
  return [...posts].sort((a, b) => {
    const rankA = getFeaturedResourceRank(a.attributes.slug);
    const rankB = getFeaturedResourceRank(b.attributes.slug);
    const featuredA = rankA >= 0;
    const featuredB = rankB >= 0;

    if (featuredA && featuredB) return rankA - rankB;
    if (featuredA && !featuredB) return -1;
    if (!featuredA && featuredB) return 1;

    const dateA = getPostPublishTimestamp(a);
    const dateB = getPostPublishTimestamp(b);
    return dateB - dateA;
  });
}

/**
 * Popular blogs for article and author pages - sorted by publish date,
 * matching the single-blog "Popular Blogs" section in production.
 */
export function getPopularResourcePosts(
  posts: ResourceBlogPost[],
  options?: { excludeSlug?: string; limit?: number },
): ResourceBlogPost[] {
  const limit = options?.limit ?? 3;
  const excludeSlug = options?.excludeSlug?.trim().toLowerCase();

  return [...posts]
    .filter((post) => {
      const slug = post?.attributes?.slug?.trim().toLowerCase();
      if (!slug) return false;
      if (excludeSlug && slug === excludeSlug) return false;
      return true;
    })
    .sort(
      (a, b) =>
        getPostPublishTimestamp(b) -
        getPostPublishTimestamp(a),
    )
    .slice(0, limit);
}

type FilterResourcePostsOptions = {
  posts: ResourceBlogPost[];
  activeCategory: string;
  searchQuery: string;
};

export function filterResourcePosts({
  posts,
  activeCategory,
  searchQuery,
}: FilterResourcePostsOptions): ResourceBlogPost[] {
  let results = posts.filter((post) => post?.attributes?.slug);

  const trimmedSearch = searchQuery.trim();
  if (trimmedSearch) {
    const query = trimmedSearch.toLowerCase();
    results = results.filter((post) =>
      post.attributes.title?.toLowerCase().includes(query),
    );
  }

  if (activeCategory && activeCategory !== "All") {
    results = results.filter((post) =>
      postMatchesCategory(post, activeCategory),
    );
  }

  return results;
}

/**
 * Fetches popular resource posts across endpoints efficiently.
 * Only pulls a small number of posts (up to limit) per endpoint, sorts by date, and takes the top N.
 */
export async function fetchPopularResourcePosts(
  strapiUrl: string,
  limit = 3,
): Promise<ResourceBlogPost[]> {
  if (!strapiUrl?.trim()) return [];

  try {
    const fetchPromises = RESOURCE_POST_ENDPOINTS.map(async (endpoint) => {
      const url = `${strapiUrl.replace(/\/+$/, "")}/api/${endpoint}?populate=*&sort=createdAt:desc&filters[publishedAt][$notNull]=true&pagination[page]=1&pagination[pageSize]=${limit}`;
      const res = await fetch(url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: unknown[] };
      return (Array.isArray(json.data) ? json.data : [])
        .map(normalizeResourcePost)
        .filter((post): post is ResourceBlogPost =>
          Boolean(post?.attributes?.slug),
        );
    });

    const results = await Promise.all(fetchPromises);
    const combined = results.flat();

    // Sort by publish date descending
    return combined
      .sort(
        (a, b) =>
          getPostPublishTimestamp(b) -
          getPostPublishTimestamp(a),
      )
      .slice(0, limit);
  } catch (error) {
    console.error("Failed to fetch popular resource posts:", error);
    return [];
  }
}
