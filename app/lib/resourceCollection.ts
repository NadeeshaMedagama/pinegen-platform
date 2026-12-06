/**
 * Client-safe collection query builders, post normalizer and page-1 ordering for `/resources` and
 * `/resources/{category}` (spec: E3 · D16 · S6). `ResourcesPageClient` imports these.
 *
 * The cached server-side page-1 fetcher is `fetchResourcesFirstPage` in
 * `app/lib/resourceCollection.server.ts` (DECISIONS.md PR-12). Both sides use the helpers here, so the
 * server-side initial query and the client-side pagination/filter query stay 100% identical
 * (`sort=createdAt:desc`, featured-slug ordering, and D16 publish dates without current-time
 * fallbacks) and the server-rendered HTML cards match the `CollectionPage` `ItemList` exactly.
 */
import { getFeaturedResourceRank } from "@/app/lib/featuredResourceSlugs";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import { getResourceItemUrlFromPost } from "@/app/lib/resourceRouting";

export const RESOURCES_ITEMS_PER_PAGE = 9;

export const RESOURCES_HUB_FALLBACK_SEO = {
  title: "PineGen AI | TradingView Pine Script Resources, Guides & Blog",
  description:
    "Unlock the power of Pine Script AI with PineGen AI resources. Explore guides on Pine Script code generator, TradingView strategy generator workflows, Pine Script backtesting, strategy optimization, and risk management to build and improve smarter TradingView strategies.",
} as const;

export const RESOURCE_COLLECTION_FIELDS = [
  "title",
  "slug",
  "description",
  "publishedAt",
  "createdAt",
  "updatedAt",
  "metaauthor",
  "phoneViewAlt",
  "Types",
] as const;

export interface ResourceCollectionPost {
  id: number;
  attributes: {
    title: string;
    slug: string;
    phone?: { data: { attributes: { url: string } } };
    phoneView?: { data: { attributes: { url: string } } };
    image1Alt?: string;
    image2Alt?: string;
    desktopViewAlt?: string;
    phoneViewAlt?: string;
    createdAt?: string;
    updatedAt?: string;
    publishedAt: string;
    Types?: string[];
    metadescription?: string;
    metatitle?: string;
    metakeyword?: string;
    metaauthor?: string;
    metaauthors?: Array<{ name: string; slug: string; bio?: string }>;
    authors?: unknown;
    trendingblog?: boolean;
    description: string;
    description2?: string;
    description3?: string;
    category?: string | { name: string } | null;
  };
}

export interface ResourcesInitialData {
  hotPosts: ResourceCollectionPost[];
  regularPosts: ResourceCollectionPost[];
  totalRegularCount: number;
  firstPagePosts: ResourceCollectionPost[];
  initialCategoryTitle: string;
}

function extractCategoryName(post: unknown): string | null {
  if (!post || typeof post !== "object") return null;
  const record = post as Record<string, unknown>;
  const attrs =
    record.attributes && typeof record.attributes === "object"
      ? (record.attributes as Record<string, unknown>)
      : record;
  const category = attrs.category;
  if (!category) return null;
  if (typeof category === "object" && category !== null && "name" in category) {
    const name = (category as { name?: unknown }).name;
    return typeof name === "string" && name.trim() ? name.trim() : null;
  }
  if (typeof category === "string" && category.trim()) return category.trim();
  return null;
}

/** Normalize a Strapi hot or regular post for the `/resources` collection grid (spec: D16). */
export function normalizeCollectionPost(
  post: unknown,
): ResourceCollectionPost | null {
  if (!post || typeof post !== "object") return null;
  const record = post as Record<string, unknown>;

  if (record.attributes && typeof record.attributes === "object") {
    const attrs = record.attributes as Record<string, unknown>;
    const pubDate = getPostPublishDate(attrs) ?? "";
    const modDate = getPostModifiedDate(attrs);
    return {
      id: Number(record.id) || 0,
      attributes: {
        ...(attrs as ResourceCollectionPost["attributes"]),
        slug: String(attrs.slug || ""),
        title: String(attrs.title || ""),
        description: String(attrs.description || ""),
        category: extractCategoryName(record),
        publishedAt: pubDate,
        createdAt:
          typeof attrs.createdAt === "string" && attrs.createdAt.trim()
            ? attrs.createdAt.trim()
            : undefined,
        updatedAt: modDate,
      },
    };
  }

  const { id, documentId, createdAt, updatedAt, publishedAt, ...attrs } = record;
  const pubDate = getPostPublishDate({ publishedAt, createdAt }) ?? "";
  const modDate = getPostModifiedDate({ updatedAt, publishedAt, createdAt });
  return {
    id: Number(id || documentId) || 0,
    attributes: {
      ...(attrs as ResourceCollectionPost["attributes"]),
      slug: String(attrs.slug || ""),
      title: String(attrs.title || ""),
      description: String(attrs.description || ""),
      category: extractCategoryName(record),
      publishedAt: pubDate,
      createdAt:
        typeof createdAt === "string" && createdAt.trim()
          ? createdAt.trim()
          : undefined,
      updatedAt: modDate,
    },
  };
}

/** Filter hot posts by category and search query (matches `ResourcesPageClient`). */
export function filterHotCollectionPosts(
  hotPosts: readonly ResourceCollectionPost[],
  activeCategory: string,
  searchQuery = "",
): ResourceCollectionPost[] {
  return hotPosts.filter((post) => {
    if (activeCategory && activeCategory !== "All") {
      const cat = post.attributes?.category;
      const catName =
        typeof cat === "object" && cat !== null && "name" in cat
          ? cat.name
          : cat;
      const categoryMatch = catName === activeCategory;
      const typesMatch =
        Array.isArray(post.attributes?.Types) &&
        post.attributes.Types.includes(activeCategory);
      if (!categoryMatch && !typesMatch) return false;
    }
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      if (!post.attributes?.title?.toLowerCase().includes(query)) return false;
    }
    return true;
  });
}

/** Combine and order page-1 posts identically on server and client (spec: E3). */
export function sortFirstPageCollectionPosts(
  filteredHotPosts: readonly ResourceCollectionPost[],
  regularPosts: readonly ResourceCollectionPost[],
): ResourceCollectionPost[] {
  return [...filteredHotPosts, ...regularPosts].sort((a, b) => {
    const rankA = getFeaturedResourceRank(a.attributes?.slug);
    const rankB = getFeaturedResourceRank(b.attributes?.slug);
    const featuredA = rankA >= 0;
    const featuredB = rankB >= 0;
    if (featuredA && featuredB) return rankA - rankB;
    if (featuredA && !featuredB) return -1;
    if (!featuredA && featuredB) return 1;
    return 0;
  });
}

/** Build the exact Strapi query params for hot posts (`sort=createdAt:desc`, spec: D16). */
export function buildHotPostsQueryParams(): URLSearchParams {
  const params = new URLSearchParams({
    "filters[publishedAt][$notNull]": "true",
    "pagination[page]": "1",
    "pagination[pageSize]": "100",
    "sort": "createdAt:desc",
    "populate[phoneView][fields][0]": "url",
    "populate[category][fields][0]": "name",
    "populate[metaauthors][fields][0]": "name",
    "populate[metaauthors][fields][1]": "slug",
    "populate[metaauthors][fields][2]": "bio",
  });
  RESOURCE_COLLECTION_FIELDS.forEach((field, index) => {
    params.append(`fields[${index}]`, field);
  });
  return params;
}

/** Build the exact Strapi query params for regular posts (`sort=createdAt:desc`, spec: D16). */
export function buildRegularPostsQueryParams(options: {
  start: number;
  limit: number;
  activeCategory: string;
  searchQuery?: string;
}): URLSearchParams {
  const params = new URLSearchParams({
    "filters[publishedAt][$notNull]": "true",
    "pagination[start]": String(options.start),
    "pagination[limit]": String(options.limit),
    "sort": "createdAt:desc",
    "populate[phoneView][fields][0]": "url",
    "populate[category][fields][0]": "name",
    "populate[metaauthors][fields][0]": "name",
    "populate[metaauthors][fields][1]": "slug",
    "populate[metaauthors][fields][2]": "bio",
  });
  RESOURCE_COLLECTION_FIELDS.forEach((field, index) => {
    params.append(`fields[${index}]`, field);
  });

  if (options.activeCategory && options.activeCategory !== "All") {
    params.append(
      "filters[$or][0][category][name][$eq]",
      options.activeCategory,
    );
    params.append("filters[$or][1][Types][$contains]", options.activeCategory);
  }

  if (options.searchQuery?.trim()) {
    params.append("filters[title][$containsi]", options.searchQuery.trim());
  }

  return params;
}

/** Project rendered server posts into `CollectionTemplate` `ItemList` items in exact display order. */
export function toCollectionPostSummaries(
  posts: readonly ResourceCollectionPost[],
  toAbsoluteUrl: (path: string) => string,
): Array<{ title: string; url: string }> {
  return posts
    .map((post) => {
      const title = String(post.attributes?.title ?? "").trim();
      const path = getResourceItemUrlFromPost(post);
      if (!title || !path) return null;
      return {
        title,
        url: toAbsoluteUrl(path),
      };
    })
    .filter((entry): entry is { title: string; url: string } => entry !== null);
}
