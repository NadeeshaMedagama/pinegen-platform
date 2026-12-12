import { Metadata } from "next";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import { SEO_SITE_NAME } from "@/config/seoConfig";
import {
  getCategoryIdFromTitle,
  getAuthorPagePath,
} from "@/app/lib/resourceRouting";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";
import { fetchStrapiJson, isStrapiUnavailableError } from "@/app/lib/strapiAvailability";
import {
  filterResourcePosts,
  mergeAndSortResourcePosts,
  normalizeResourcePost,
  RESOURCE_POST_ENDPOINTS,
  type ResourceBlogPost,
} from "@/app/lib/resourcePosts";

// --- Types ---

export const DEFAULT_AUTHOR_NAME = "PineGen AI";

export type AuthorEntityType = "Person" | "Organization";

export type Author = {
  name: string;
  slug: string;
  /** True when backed by a Strapi `/api/authors` relation; false for text-only `metaauthor` bylines (spec: N29). */
  hasStrapiRecord?: boolean;
};

export type AuthorProfile = Author & {
  bio: string;
  /** Absolute Strapi author photo URL when populated in Strapi (spec: D8). */
  image?: string;
  /** Real Strapi author photo width when known. */
  imageWidth?: number;
  /** Real Strapi author photo height when known. */
  imageHeight?: number;
  /** Author's own profile URLs when populated in Strapi (spec: D8). */
  sameAs?: string[];
  /** Author role / title when populated in Strapi (spec: D8). */
  jobTitle?: string;
  /** Explicit Strapi entity type (`"Person" | "Organization"`). Never guessed from the name (spec: D8). */
  type?: AuthorEntityType;
  /** Strapi author record creation timestamp (`ProfilePage.dateCreated`; spec: v8 · Q5). */
  createdAt?: string;
  /** Strapi author record modification timestamp (`ProfilePage.dateModified`; spec: v8 · Q5). */
  updatedAt?: string;
};

export type AuthorWithBio = Author & { bio: string };

export type PostAttributesWithAuthors = {
  metaauthors?: Author[];
  metaauthor?: string | null;
  authors?: unknown;
};

export type ResourcePostWithAuthors = {
  attributes?: PostAttributesWithAuthors;
};

// --- D8 field normalization helpers (pure, client-safe) ---

const PLACEHOLDER_MEDIA_PATH = "/placeholder-image.jpg";

function pickNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function isValidHttpUrl(value: string): boolean {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function parsePositiveDimension(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  }
  return undefined;
}

function extractRawMediaInfo(
  media: unknown,
): { url: string; width?: number; height?: number } | undefined {
  if (!media) return undefined;
  if (typeof media === "string") {
    const trimmed = media.trim();
    return trimmed && trimmed !== PLACEHOLDER_MEDIA_PATH
      ? { url: trimmed }
      : undefined;
  }
  if (Array.isArray(media)) {
    for (const item of media) {
      const candidate = extractRawMediaInfo(item);
      if (candidate) return candidate;
    }
    return undefined;
  }
  if (typeof media === "object") {
    const record = media as Record<string, unknown>;
    if ("data" in record && record.data) {
      return extractRawMediaInfo(record.data);
    }
    if ("attributes" in record && record.attributes) {
      const nested = extractRawMediaInfo(record.attributes);
      if (nested) return nested;
    }
    if (typeof record.url === "string") {
      const trimmed = record.url.trim();
      if (!trimmed || trimmed === PLACEHOLDER_MEDIA_PATH) return undefined;
      const width = parsePositiveDimension(record.width);
      const height = parsePositiveDimension(record.height);
      return {
        url: trimmed,
        ...(width !== undefined && height !== undefined
          ? { width, height }
          : {}),
      };
    }
  }
  return undefined;
}

function resolveAuthorImage(
  media: unknown,
  strapiUrl?: string,
): { url: string; width?: number; height?: number } | undefined {
  const info = extractRawMediaInfo(media);
  if (!info) return undefined;
  let resolvedUrl: string | undefined;
  if (/^https?:\/\//i.test(info.url)) {
    resolvedUrl = isValidHttpUrl(info.url) ? info.url : undefined;
  } else {
    const base = (strapiUrl || "").trim().replace(/\/+$/, "");
    if (!base || !isValidHttpUrl(base)) return undefined;
    const combined = `${base}${info.url.startsWith("/") ? info.url : `/${info.url}`}`;
    resolvedUrl = isValidHttpUrl(combined) ? combined : undefined;
  }
  if (!resolvedUrl) return undefined;
  return {
    url: resolvedUrl,
    ...(info.width !== undefined && info.height !== undefined
      ? { width: info.width, height: info.height }
      : {}),
  };
}

function parseExplicitAuthorType(
  source: Record<string, unknown>,
): AuthorEntityType | undefined {
  const candidate =
    pickNonEmptyString(source.type) ??
    pickNonEmptyString(source.authorType) ??
    pickNonEmptyString(source.entityType) ??
    pickNonEmptyString(source.kind);

  if (!candidate) return undefined;
  const lower = candidate.toLowerCase();
  if (lower === "organization") return "Organization";
  if (lower === "person") return "Person";
  return undefined;
}

function parseSameAsLinks(raw: unknown): string[] | undefined {
  const candidates: string[] = [];

  if (typeof raw === "string") {
    for (const part of raw.split(/[\s,]+/)) {
      const trimmed = part.trim();
      if (trimmed) candidates.push(trimmed);
    }
  } else if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) {
        candidates.push(item.trim());
      } else if (item && typeof item === "object" && "url" in item) {
        const url = (item as Record<string, unknown>).url;
        if (typeof url === "string" && url.trim()) {
          candidates.push(url.trim());
        }
      }
    }
  } else if (raw && typeof raw === "object") {
    for (const value of Object.values(raw as Record<string, unknown>)) {
      if (typeof value === "string" && value.trim()) {
        candidates.push(value.trim());
      }
    }
  }

  const valid = [...new Set(candidates.filter(isValidHttpUrl))];
  return valid.length > 0 ? valid : undefined;
}

// --- Post author resolution ---

export function slugifyAuthorName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function unwrapAuthorsRaw(raw: unknown): unknown[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;

  if (typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    if (Array.isArray(record.data)) return record.data;
  }

  return [];
}

function normalizeAuthorFromRelation(raw: unknown): Author | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as Record<string, unknown>;
  const source =
    record.attributes && typeof record.attributes === "object"
      ? (record.attributes as Record<string, unknown>)
      : record;

  const slug = String(source.slug || "")
    .trim()
    .toLowerCase();
  const name = String(source.name || "").trim();
  if (!slug || !name) return null;

  return { slug, name, hasStrapiRecord: true };
}

function parseAuthorNamesFromMetaString(value: string): string[] {
  return value
    .split(/\s*,\s*|\s+and\s+/i)
    .map((name) => name.trim())
    .filter(Boolean);
}

const LEGACY_DEFAULT_META_AUTHOR_SLUGS = new Set([
  "ranga-technologies",
  "pinegen-ai",
]);

function authorsFromMetaAuthorString(metaauthor: string): Author[] {
  const authors: Author[] = [];
  const seen = new Set<string>();

  for (const name of parseAuthorNamesFromMetaString(metaauthor)) {
    const slug = slugifyAuthorName(name);
    if (!slug || seen.has(slug)) continue;
    // Ignore Strapi's default text placeholder ("Ranga Technologies" / "PineGen AI") when no
    // Strapi author relation (`metaauthors` / `authors`) is linked, so authorless posts resolve
    // to `[]` -> `author: { "@id": "https://www.pinegen.ai/#organization" }` (spec: D8 · N31 · P8-1).
    if (LEGACY_DEFAULT_META_AUTHOR_SLUGS.has(slug)) continue;
    seen.add(slug);
    authors.push({ name, slug, hasStrapiRecord: false });
  }

  return authors;
}

export function resolveAuthorsForMeta(
  attributes?: PostAttributesWithAuthors,
): Author[] {
  const fromMeta = unwrapAuthorsRaw(attributes?.metaauthors)
    .map(normalizeAuthorFromRelation)
    .filter((author): author is Author => Boolean(author?.slug));
  if (fromMeta.length > 0) return fromMeta;

  const fromRelation = unwrapAuthorsRaw(attributes?.authors)
    .map(normalizeAuthorFromRelation)
    .filter((author): author is Author => Boolean(author?.slug));
  if (fromRelation.length > 0) return fromRelation;

  const rawMetaauthor = attributes?.metaauthor || (attributes as any)?.metaauthour;
  if (typeof rawMetaauthor === "string" && rawMetaauthor.trim() !== "") {
    return authorsFromMetaAuthorString(rawMetaauthor);
  }

  return [];
}

export function extractPostAuthors(
  post: ResourcePostWithAuthors,
): AuthorWithBio[] {
  const bioBySlug = new Map<string, string>();
  for (const raw of unwrapAuthorsRaw(post.attributes?.authors)) {
    const author = normalizeAuthorFromRelation(raw);
    if (!author?.slug) continue;

    const record = raw as Record<string, unknown>;
    const source =
      record.attributes && typeof record.attributes === "object"
        ? (record.attributes as Record<string, unknown>)
        : record;
    bioBySlug.set(author.slug, String(source.bio || ""));
  }

  return resolveAuthorsForMeta(post.attributes).map((author) => ({
    ...author,
    bio: bioBySlug.get(author.slug) || "",
  }));
}

export function formatAuthorNames(names: string[]): string {
  const cleaned = names.map((name) => name.trim()).filter(Boolean);
  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} and ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(", ")} and ${cleaned[cleaned.length - 1]}`;
}

export function getAuthorNameSeparator(index: number, total: number): string {
  if (index >= total - 1) return "";
  return index === total - 2 ? " and " : ", ";
}

// --- Author profiles ---

type StrapiAuthorRecord = Record<string, unknown> & {
  attributes?: Record<string, unknown>;
};

export function normalizeStrapiAuthor(
  raw: unknown,
  strapiUrl?: string,
): AuthorProfile | null {
  if (!raw || typeof raw !== "object") return null;

  const record = raw as StrapiAuthorRecord;
  const source =
    record.attributes && typeof record.attributes === "object"
      ? record.attributes
      : record;

  const slug = String(source.slug || "")
    .trim()
    .toLowerCase();
  const name = String(source.name || "").trim();
  if (!slug || !name) return null;

  const resolvedImage = resolveAuthorImage(
    source.image ?? source.photo ?? source.avatar ?? source.profileImage,
    strapiUrl,
  );
  const sameAs = parseSameAsLinks(
    source.sameAs ?? source.socialLinks ?? source.socials,
  );
  const jobTitle = pickNonEmptyString(
    source.jobTitle ?? source.role ?? source.job_title,
  );
  const type = parseExplicitAuthorType(source);
  const createdAt = pickNonEmptyString(source.createdAt ?? record.createdAt);
  const updatedAt = pickNonEmptyString(source.updatedAt ?? record.updatedAt);

  return {
    slug,
    name,
    bio: String(source.bio || ""),
    hasStrapiRecord: true,
    ...(resolvedImage ? { image: resolvedImage.url } : {}),
    ...(resolvedImage?.width && resolvedImage?.height
      ? { imageWidth: resolvedImage.width, imageHeight: resolvedImage.height }
      : {}),
    ...(sameAs ? { sameAs } : {}),
    ...(jobTitle ? { jobTitle } : {}),
    ...(type ? { type } : {}),
    ...(createdAt ? { createdAt } : {}),
    ...(updatedAt ? { updatedAt } : {}),
  };
}

/**
 * Loads one Strapi author by slug.
 *
 * By default a failed request counts as "no author" (callers such as the schema AuthorService
 * degrade gracefully). The author page passes `throwOnUnavailable: true`: a network error,
 * timeout or 5xx then throws StrapiUnavailableError, so the page answers a temporary HTTP 500
 * instead of a 404 for an author that exists.
 */
export async function fetchAuthorBySlug(
  strapiUrl: string,
  slug: string,
  options: { throwOnUnavailable?: boolean } = {},
): Promise<AuthorProfile | null> {
  const normalized = slug.trim().toLowerCase();
  if (!strapiUrl || !normalized) return null;

  const base = strapiUrl.replace(/\/+$/, "");
  const url =
    `${base}/api/authors` +
    `?filters[slug][$eq]=${encodeURIComponent(normalized)}&populate=*`;

  try {
    const json = (await fetchStrapiJson(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })) as { data?: unknown[] } | null;
    const records = Array.isArray(json?.data) ? json.data : [];
    return normalizeStrapiAuthor(records[0], base) ?? null;
  } catch (error) {
    if (options.throwOnUnavailable && isStrapiUnavailableError(error)) throw error;
    return null;
  }
}

export const AUTHOR_NOT_FOUND_METADATA: Metadata = {
  title: "Author Not Found",
  description: "The requested author profile could not be found.",
  robots: { index: false, follow: false },
};

function truncateDescription(value: string, max = 160): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}...`;
}

async function authorHasPublishedPosts(
  baseStrapiUrl: string,
  authorSlug: string,
): Promise<boolean> {
  let checkedAtLeastOneEndpoint = false;
  for (const endpoint of RESOURCE_POST_ENDPOINTS) {
    const query = buildStrapiPostsQuery({
      page: 1,
      pageSize: 1,
      authorSlug,
    });
    try {
      const response = await fetch(`${baseStrapiUrl}/api/${endpoint}?${query}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        next: { revalidate: 300 },
      });
      if (!response || !response.ok) {
        continue;
      }
      const json = (await response.json()) as {
        data?: unknown[];
        meta?: { pagination?: { total?: number } };
      };
      if (!Array.isArray(json?.data)) {
        continue;
      }
      checkedAtLeastOneEndpoint = true;
      const total = json.meta?.pagination?.total ?? json.data.length;
      if (total > 0 || json.data.length > 0) {
        return true;
      }
    } catch {
      continue;
    }
  }
  return checkedAtLeastOneEndpoint ? false : true;
}

/**
 * Returns ONLY Strapi `/api/authors` records that have at least one published post for the XML sitemap
 * (spec: D15 · N29 · Q2). Text-only byline names and 0-post author profiles are excluded.
 */
export async function fetchAllAuthorsForSiteMap(
  strapiUrl: string | undefined,
): Promise<AuthorProfile[]> {
  const base = strapiUrl?.replace(/\/+$/, "");
  if (!base) return [];

  const bySlug = new Map<string, AuthorProfile>();
  const pageSize = 100;
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const url =
      `${base}/api/authors?populate=*` +
      `&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        next: { revalidate: 300 },
      });
      if (!response.ok) break;

      const json = (await response.json()) as {
        data?: unknown[];
        meta?: { pagination?: { pageCount?: number } };
      };
      const records = Array.isArray(json.data) ? json.data : [];

      for (const record of records) {
        const profile = normalizeStrapiAuthor(record, base);
        if (profile?.slug) bySlug.set(profile.slug, profile);
      }

      const pageCount = json.meta?.pagination?.pageCount ?? page;
      hasMore = page < pageCount;
      page += 1;
    } catch {
      break;
    }
  }

  const allProfiles = [...bySlug.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const visibilityFlags = await Promise.all(
    allProfiles.map((profile) => authorHasPublishedPosts(base, profile.slug)),
  );
  return allProfiles.filter((_, index) => visibilityFlags[index]);
}

function buildAuthorCanonicalUrl(baseUrl: string, slug: string): string {
  return `${baseUrl.replace(/\/+$/, "")}${getAuthorPagePath(slug)}`;
}

export function buildAuthorDescription(author: AuthorProfile): string {
  const bio = author.bio.trim();
  if (bio) return truncateDescription(bio);

  return truncateDescription(
    `Read articles by ${author.name} on Pine Script, trading strategies, and PineGen AI workflows.`,
  );
}

export async function resolveAuthorBySlug(
  strapiUrl: string | undefined,
  slug: string,
  options: { throwOnUnavailable?: boolean } = {},
): Promise<AuthorProfile | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  if (strapiUrl) {
    return fetchAuthorBySlug(strapiUrl, normalized, options);
  }

  return null;
}

export function buildAuthorPageMetadata(params: {
  baseUrl: string;
  slug: string;
  author: AuthorProfile | null;
  /** When false (0 linked posts), mark the author profile page as noindex (spec: Q2). */
  hasPosts?: boolean;
}): Metadata {
  if (!params.author) return AUTHOR_NOT_FOUND_METADATA;

  const canonicalUrl = buildAuthorCanonicalUrl(params.baseUrl, params.slug);
  const title = `${params.author.name} | PineGen AI Resources`;
  const description = buildAuthorDescription(params.author);
  const shouldIndex = params.hasPosts !== false;

  return withDefaultSocialImages(
    {
      title,
      description,
      authors: [{ name: params.author.name }],
      alternates: {
        canonical: canonicalUrl,
      },
      robots: { index: shouldIndex, follow: true },
      openGraph: {
        url: canonicalUrl,
        siteName: SEO_SITE_NAME,
        type: "profile",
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
      imageUrl: params.author.image,
      width: params.author.imageWidth,
      height: params.author.imageHeight,
      alt: params.author.name,
    },
  );
}

// --- Author archive posts ---

export const AUTHOR_POSTS_PAGE_SIZE = 12;

type StrapiListResponse = {
  data?: unknown[];
  meta?: { pagination?: { pageCount?: number } };
};

export type AuthorPostsPagination = {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
};

export type FetchAuthorResourcePostsOptions = {
  strapiUrl: string;
  authorSlug: string;
  page?: number;
  pageSize?: number;
  category?: string;
  searchQuery?: string;
};

export type FetchAuthorResourcePostsResult = {
  posts: ResourceBlogPost[];
  popularPosts: ResourceBlogPost[];
  pagination: AuthorPostsPagination;
};

function emptyPagination(pageSize: number): AuthorPostsPagination {
  return { page: 1, pageSize, total: 0, pageCount: 1 };
}

export function getCategoryTitleFromUrlParam(param: string | null): string {
  if (!param?.trim()) return "All";
  const normalized = param.trim().toLowerCase();
  const section = RESOURCE_SECTIONS.find(
    (item) =>
      item.id.toLowerCase() === normalized ||
      item.title.toLowerCase() === normalized,
  );
  return section?.title ?? "All";
}

export function getCategoryUrlParam(categoryTitle: string): string | null {
  if (!categoryTitle || categoryTitle === "All") return null;
  return getCategoryIdFromTitle(categoryTitle);
}

function buildStrapiPostsQuery(options: {
  searchQuery?: string;
  page: number;
  pageSize: number;
  authorSlug?: string;
  category?: string;
}): string {
  const params = new URLSearchParams();
  params.set("populate", "*");
  params.set("sort", "createdAt:desc");
  params.set("filters[publishedAt][$notNull]", "true");
  params.set("pagination[page]", String(options.page));
  params.set("pagination[pageSize]", String(options.pageSize));

  const search = options.searchQuery?.trim();
  if (search) {
    params.set("filters[title][$containsi]", search);
  }

  // Filter strictly by Strapi author relation slug (no null-author fallback for ranga-technologies; spec: P8-1).
  if (options.authorSlug) {
    params.set("filters[$and][0][metaauthors][slug][$eq]", options.authorSlug);
  }

  const activeCategory = options.category?.trim();
  if (activeCategory && activeCategory !== "All") {
    params.set("filters[$and][1][$or][0][category][name][$eq]", activeCategory);
    params.set("filters[$and][1][$or][1][Types][$contains]", activeCategory);
  }

  return params.toString();
}

async function fetchAllFromEndpoint(
  strapiUrl: string,
  endpoint: string,
  options: { searchQuery?: string; authorSlug?: string; category?: string },
): Promise<ResourceBlogPost[]> {
  const pageSize = 100;
  const maxPages = 100;
  let page = 1;
  let hasMore = true;
  const allPosts: ResourceBlogPost[] = [];

  while (hasMore && page <= maxPages) {
    const query = buildStrapiPostsQuery({
      searchQuery: options.searchQuery,
      page,
      pageSize,
      authorSlug: options.authorSlug,
      category: options.category,
    });

    const base = strapiUrl.replace(/\/+$/, "");
    const response = await fetch(`${base}/api/${endpoint}?${query}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("API fetch failed");
    }

    const json = (await response.json()) as StrapiListResponse;
    const pagePosts = (Array.isArray(json.data) ? json.data : [])
      .map(normalizeResourcePost)
      .filter((post): post is ResourceBlogPost => Boolean(post?.attributes?.slug));

    if (pagePosts.length === 0) break;

    allPosts.push(...pagePosts);

    const pageCount = json.meta?.pagination?.pageCount ?? page;
    hasMore = page < pageCount;
    page += 1;
  }

  return allPosts;
}

async function fetchAuthorPostsForSlug(
  strapiUrl: string,
  endpoint: string,
  authorSlug: string,
  searchQuery?: string,
  category?: string,
): Promise<ResourceBlogPost[]> {
  return fetchAllFromEndpoint(strapiUrl, endpoint, {
    searchQuery,
    authorSlug,
    category,
  });
}

export async function fetchAuthorResourcePosts(
  options: FetchAuthorResourcePostsOptions,
): Promise<FetchAuthorResourcePostsResult> {
  const {
    strapiUrl,
    authorSlug,
    page = 1,
    pageSize = AUTHOR_POSTS_PAGE_SIZE,
    category = "All",
    searchQuery = "",
  } = options;

  const normalizedSlug = authorSlug.trim().toLowerCase();
  const safePageSize = Math.min(Math.max(1, pageSize), 50);
  const safePage = Math.max(1, Math.floor(page || 1));

  if (!strapiUrl?.trim() || !normalizedSlug) {
    return {
      posts: [],
      popularPosts: [],
      pagination: emptyPagination(safePageSize),
    };
  }

  const endpointResults = await Promise.all(
    RESOURCE_POST_ENDPOINTS.map((endpoint) =>
      fetchAuthorPostsForSlug(
        strapiUrl,
        endpoint,
        normalizedSlug,
        searchQuery,
        category,
      ),
    ),
  );

  const allAuthorPosts = mergeAndSortResourcePosts(endpointResults.flat());

  const filteredPosts = filterResourcePosts({
    posts: allAuthorPosts,
    activeCategory: category,
    searchQuery,
  });

  const total = filteredPosts.length;
  const pageCount = Math.max(1, Math.ceil(total / safePageSize));
  const clampedPage = Math.min(safePage, pageCount);
  const start = (clampedPage - 1) * safePageSize;
  const posts = filteredPosts.slice(start, start + safePageSize);

  const popularPosts = filteredPosts.slice(0, 3);

  return {
    posts,
    popularPosts,
    pagination: {
      page: clampedPage,
      pageSize: safePageSize,
      total,
      pageCount,
    },
  };
}
