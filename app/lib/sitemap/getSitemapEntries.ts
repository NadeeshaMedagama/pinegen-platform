import type { MetadataRoute } from "next";
import getConfig from "@/app/utils/config";
import {
  getAuthorPagePath,
  getSectionIdFromPostAttributes,
} from "@/app/lib/resourceRouting";
import { fetchAllAuthorsForSiteMap } from "@/app/resources/authors/lib/authors";
import type { SeoIndexableRegion } from "@/config/seoConfig";
import { buildAbsoluteUrl, buildLanguageAlternates, resolveCanonicalPath } from "@/lib/seo";
import { normalizePath } from "@/lib/urls/normalize";
import { discoverSiteMapRoutesUncached } from "./discoverAppRoutesCore";
import { isNextRedirectSourcePath } from "./htmlSiteMapRedirectSources";
import {
  getSitemapChangeFrequency,
  getSitemapPriority,
  globalMarketingPathFromRoute,
  isPublicSitemapPath,
  regionalLocaleFromPath,
  shouldEmitSitemapHreflang,
} from "./sitemapIndexability";

interface BlogPost {
  slug: string;
  updatedAt?: string;
  createdAt?: string;
}

type ResourceSitemapPost = BlogPost & {
  Types?: string[] | string;
  category?: string | { name?: string };
};

function buildMainPageAlternates(path: string, currentLanguage?: string) {
  const globalPath = path === "" ? "/" : path;
  const regionCode = currentLanguage || "global";
  const canonicalPath = resolveCanonicalPath(regionCode as any, globalPath);

  const origin = getConfig().MAIN_DOMAIN;
  return {
    canonical: buildAbsoluteUrl(canonicalPath, { origin }),
    languages: buildLanguageAlternates(globalPath, { origin }),
  };
}

function sitemapUrl(path: string, origin: string): string {
  return buildAbsoluteUrl(path, { origin });
}

async function fetchResourcePosts(
  strapiUrl: string,
  endpoint: string,
  revalidateSeconds: number,
): Promise<ResourceSitemapPost[]> {
  try {
    const pageSize = 100;
    let page = 1;
    const allPosts: ResourceSitemapPost[] = [];
    let hasMore = true;

    while (hasMore) {
      const response = await fetch(
        `${strapiUrl}/api/${endpoint}?fields[0]=slug&fields[1]=updatedAt&fields[2]=createdAt&fields[3]=Types&populate[category]=*&pagination[page]=${page}&pagination[pageSize]=${pageSize}`,
        { next: { revalidate: revalidateSeconds } },
      );
      if (!response.ok) break;

      const data = await response.json();
      const items = Array.isArray(data?.data) ? data.data : [];

      const pagePosts: ResourceSitemapPost[] = items
        .map((item: any) => item?.attributes ?? item)
        .filter((entry: any) => Boolean(entry?.slug))
        .map((entry: any) => ({
          slug: String(entry.slug)
            .trim()
            .replace(/^(\/|%2f)+/i, "")
            .replace(/(\/|%2f)+$/i, ""),
          updatedAt: entry.updatedAt,
          createdAt: entry.createdAt,
          Types: entry.Types,
          category: entry.category,
        }))
        .filter((post: ResourceSitemapPost) => post.slug.length > 0);

      allPosts.push(...pagePosts);

      const pagination = data?.meta?.pagination;
      if (typeof pagination?.pageCount === "number") {
        hasMore = page < pagination.pageCount;
      } else {
        hasMore = pagePosts.length === pageSize;
      }
      page += 1;
    }

    return allPosts;
  } catch {
    return [];
  }
}

import { getRouteLastModified } from "./routeLastmod";

function staticSitemapEntries(
  origin: string,
): MetadataRoute.Sitemap {
  const routes = discoverSiteMapRoutesUncached()
    .map((route) => normalizePath(route.path))
    .filter(isPublicSitemapPath);

  return routes.map((path) => {
    const entry: MetadataRoute.Sitemap[number] = {
      url: sitemapUrl(path, origin),
      lastModified: getRouteLastModified(path),
      changeFrequency: getSitemapChangeFrequency(path),
      priority: getSitemapPriority(path),
    };

    if (shouldEmitSitemapHreflang(path)) {
      const globalPath = globalMarketingPathFromRoute(path);
      const locale = regionalLocaleFromPath(path);
      const hreflangPath =
        globalPath === "/" ? "" : globalPath;
      entry.alternates = buildMainPageAlternates(
        hreflangPath,
        locale as SeoIndexableRegion | undefined,
      );
    }

    return entry;
  });
}

/** Same data as the former `app/sitemap.ts` MetadataRoute export. */
export async function getSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const revalidateSeconds = 300;
  const baseUrl = getConfig().MAIN_DOMAIN;
  const strapiUrl = getConfig().STRAPI_URL?.replace(/\/+$/, "");

  const staticRoutes = staticSitemapEntries(baseUrl);

  const [resourcePosts, strapiAuthors] = strapiUrl
    ? await Promise.all([
        Promise.all([
          fetchResourcePosts(strapiUrl, "pine-script-ais", revalidateSeconds),
          fetchResourcePosts(
            strapiUrl,
            "pine-script-ai-hot-blogs",
            revalidateSeconds,
          ),
        ]).then((lists) => lists.flat()),
        fetchAllAuthorsForSiteMap(strapiUrl),
      ])
    : [[], []];

  const resourceItemRoutes = resourcePosts
    .map((post) => {
      const sectionId = getSectionIdFromPostAttributes({
        Types: post.Types,
        category: post.category,
      });
      if (!sectionId) return null;
      const slugLower = String(post.slug || "")
        .trim()
        .toLowerCase()
        .replace(/^(\/|%2f)+/i, "")
        .replace(/(\/|%2f)+$/i, "");
      if (!slugLower) return null;

      const path = `/resources/${sectionId}/${encodeURIComponent(slugLower)}`;
      if (isNextRedirectSourcePath(path)) return null;
      const postDate = post.updatedAt || post.createdAt;

      return {
        url: sitemapUrl(path, baseUrl),
        lastModified: postDate ? new Date(postDate) : undefined,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      };
    })
    .filter(Boolean) as MetadataRoute.Sitemap[number][];

  const authorRoutes: MetadataRoute.Sitemap = strapiAuthors
    .filter((author) => Boolean(author.slug))
    .map((author) => ({
      url: sitemapUrl(getAuthorPagePath(author.slug), baseUrl),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  [...staticRoutes, ...resourceItemRoutes, ...authorRoutes].forEach((entry) => {
    deduped.set(entry.url, entry);
  });

  return Array.from(deduped.values());
}
