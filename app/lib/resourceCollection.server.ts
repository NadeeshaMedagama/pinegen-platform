/**
 * Server-side page 1 of `/resources` and `/resources/{category}` (spec: E3 · D16 · DECISIONS.md PR-12).
 *
 * The client-safe query builders, normalizer and ordering live in `app/lib/resourceCollection.ts`
 * (`ResourcesPageClient` imports them); this module adds the cached Strapi loading on the server:
 * - Each Strapi list (hot posts, first page of regular posts) is cached in Next.js's Data Cache through
 *   `unstable_cache` for 5 minutes, tagged `strapi-resources-list` so a future Strapi publish webhook can
 *   clear it with `revalidateTag` (FOLLOW-UPS.md).
 * - The two Strapi calls run in parallel: regular posts are requested for a full page and trimmed once
 *   the hot posts are known, which gives exactly the posts the old sequential `limit` query returned.
 * - Every Strapi call gives up after 5 seconds, including background refreshes (the timeout lives inside
 *   the cached function).
 * - Once a list is cached, a failed or slow refresh keeps serving it (Next.js keeps the stale entry when a
 *   background refresh throws). With no cached list, a Strapi outage is thrown as `StrapiUnavailableError`,
 *   so the page answers HTTP 500 like posts, guides and authors do (PR-11): never a 200 page with an empty list.
 */
import "server-only";
import { unstable_cache } from "next/cache";
import {
  buildHotPostsQueryParams,
  buildRegularPostsQueryParams,
  filterHotCollectionPosts,
  normalizeCollectionPost,
  RESOURCES_ITEMS_PER_PAGE,
  sortFirstPageCollectionPosts,
  type ResourceCollectionPost,
  type ResourcesInitialData,
} from "@/app/lib/resourceCollection";
import { StrapiUnavailableError, fetchStrapiJson } from "@/app/lib/strapiAvailability";

/** How long a cached post list stays fresh in the Data Cache, in seconds. */
export const RESOURCES_LIST_REVALIDATE_SECONDS = 300;

/** Each server-side Strapi list call gives up after this many milliseconds. */
export const RESOURCES_LIST_TIMEOUT_MS = 5_000;

/** Data Cache tag on every server-side `/resources` post list (for `revalidateTag`). */
export const RESOURCES_LIST_CACHE_TAG = "strapi-resources-list";

const HOT_POSTS_PATH = "/api/pine-script-ai-hot-blogs";
const POSTS_PATH = "/api/pine-script-ais";

/** `fetchStrapiJson`'s contract: 2xx → body, 4xx → `null`, outage → throws `StrapiUnavailableError`. */
export type StrapiJsonFetcher = (url: string, init?: RequestInit) => Promise<unknown>;

/** The shape of `unstable_cache`, so tests can pass an in-memory stand-in. */
export type DataCacheWrapper = <TArgs extends unknown[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  keyParts: string[],
  options: { revalidate: number; tags: string[] },
) => (...args: TArgs) => Promise<TResult>;

export interface ResourcesFirstPageDeps {
  /** Defaults to Next.js `unstable_cache` (the shared Data Cache). */
  readonly cache?: DataCacheWrapper;
  /** Defaults to `fetchStrapiJson`. */
  readonly fetchJson?: StrapiJsonFetcher;
  /** Defaults to `RESOURCES_LIST_TIMEOUT_MS`. */
  readonly timeoutMs?: number;
}

interface RegularFirstPage {
  readonly posts: ResourceCollectionPost[];
  readonly total: number;
}

interface ListLoaders {
  readonly hotPosts: (base: string) => Promise<ResourceCollectionPost[]>;
  readonly regularFirstPage: (
    base: string,
    activeCategory: string,
    pageSize: number,
  ) => Promise<RegularFirstPage>;
}

function strapiRequestInit(timeoutMs: number): RequestInit {
  return {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    // The Data Cache entry (unstable_cache) holds the result; the request itself always asks Strapi.
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  };
}

function toCollectionPosts(json: unknown): ResourceCollectionPost[] {
  const data =
    json && typeof json === "object" ? (json as { data?: unknown }).data : undefined;
  return (Array.isArray(data) ? data : [])
    .map(normalizeCollectionPost)
    .filter((post): post is ResourceCollectionPost => Boolean(post?.attributes?.slug));
}

async function loadHotPosts(
  base: string,
  fetchJson: StrapiJsonFetcher,
  timeoutMs: number,
): Promise<ResourceCollectionPost[]> {
  const json = await fetchJson(
    `${base}${HOT_POSTS_PATH}?${buildHotPostsQueryParams().toString()}`,
    strapiRequestInit(timeoutMs),
  );
  // A 4xx answer (null) means Strapi has no hot-post list to give: that optional list is empty.
  return toCollectionPosts(json);
}

async function loadRegularFirstPage(
  base: string,
  activeCategory: string,
  pageSize: number,
  fetchJson: StrapiJsonFetcher,
  timeoutMs: number,
): Promise<RegularFirstPage> {
  const params = buildRegularPostsQueryParams({ start: 0, limit: pageSize, activeCategory });
  const json = await fetchJson(`${base}${POSTS_PATH}?${params.toString()}`, strapiRequestInit(timeoutMs));
  if (json === null) {
    // The post collection must always answer: a refused query (4xx) must never render as an empty page.
    throw new StrapiUnavailableError("post list query was refused (HTTP 4xx)");
  }
  const total = (json as { meta?: { pagination?: { total?: unknown } } }).meta?.pagination?.total;
  return {
    posts: toCollectionPosts(json),
    total: typeof total === "number" && Number.isFinite(total) ? total : 0,
  };
}

function createListLoaders(
  cache: DataCacheWrapper,
  fetchJson: StrapiJsonFetcher,
  timeoutMs: number,
): ListLoaders {
  return {
    hotPosts: cache(
      (base: string) => loadHotPosts(base, fetchJson, timeoutMs),
      ["resources-list", "hot-posts"],
      { revalidate: RESOURCES_LIST_REVALIDATE_SECONDS, tags: [RESOURCES_LIST_CACHE_TAG] },
    ),
    regularFirstPage: cache(
      (base: string, activeCategory: string, pageSize: number) =>
        loadRegularFirstPage(base, activeCategory, pageSize, fetchJson, timeoutMs),
      ["resources-list", "first-page-posts"],
      { revalidate: RESOURCES_LIST_REVALIDATE_SECONDS, tags: [RESOURCES_LIST_CACHE_TAG] },
    ),
  };
}

let defaultLoaders: ListLoaders | null = null;

function resolveLoaders(deps: ResourcesFirstPageDeps): ListLoaders {
  if (!deps.cache && !deps.fetchJson && deps.timeoutMs === undefined) {
    defaultLoaders ??= createListLoaders(
      unstable_cache as DataCacheWrapper,
      fetchStrapiJson,
      RESOURCES_LIST_TIMEOUT_MS,
    );
    return defaultLoaders;
  }
  return createListLoaders(
    deps.cache ?? (unstable_cache as DataCacheWrapper),
    deps.fetchJson ?? fetchStrapiJson,
    deps.timeoutMs ?? RESOURCES_LIST_TIMEOUT_MS,
  );
}

/**
 * Fetch page 1 of `/resources` or `/resources/{category}` with the same Strapi queries and ordering as
 * `ResourcesPageClient` (spec: E3 · D16), cached and time-limited as described at the top of this file.
 * @throws {StrapiUnavailableError} when Strapi can't answer and no cached list exists (the page answers 500)
 */
export async function fetchResourcesFirstPage(
  options: {
    strapiUrl: string | undefined;
    activeCategory?: string;
    itemsPerPage?: number;
  },
  deps: ResourcesFirstPageDeps = {},
): Promise<ResourcesInitialData> {
  const activeCategory = options.activeCategory?.trim() || "All";
  const itemsPerPage = options.itemsPerPage ?? RESOURCES_ITEMS_PER_PAGE;
  const base = options.strapiUrl?.trim().replace(/\/+$/, "");
  if (!base) {
    throw new StrapiUnavailableError("STRAPI_URL is not configured");
  }

  const loaders = resolveLoaders(deps);
  const [hotResult, regularResult] = await Promise.allSettled([
    loaders.hotPosts(base),
    loaders.regularFirstPage(base, activeCategory, itemsPerPage),
  ]);

  if (hotResult.status === "rejected") throw hotResult.reason;
  const hotPosts = hotResult.value;
  const filteredHot = filterHotCollectionPosts(hotPosts, activeCategory);
  const limit = itemsPerPage - filteredHot.length;

  let regularPosts: ResourceCollectionPost[] = [];
  let totalRegularCount = 0;
  // Same as the old sequential query: hot posts first, then regular posts up to a full page.
  // When hot posts already fill the page, no regular posts are shown (and a failed call doesn't matter).
  if (limit > 0) {
    if (regularResult.status === "rejected") throw regularResult.reason;
    regularPosts = regularResult.value.posts.slice(0, limit);
    totalRegularCount = regularResult.value.total;
  }

  return {
    hotPosts,
    regularPosts,
    totalRegularCount,
    firstPagePosts: sortFirstPageCollectionPosts(filteredHot, regularPosts),
    initialCategoryTitle: activeCategory,
  };
}
