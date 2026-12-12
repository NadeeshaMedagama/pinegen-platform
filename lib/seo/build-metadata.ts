import type { Metadata } from "next";
import type { RegionCode } from "@/config/regions";
import type { SeoIndexableRegion } from "@/config/seoConfig";
import { SEO_SITE_NAME } from "@/config/seoConfig";
import {
  buildAbsoluteUrl,
  buildCanonicalUrl,
  buildLanguageAlternates,
  getDefaultRobotsForRoute,
  getOpenGraphLocaleForRegion,
  resolveSeoOrigin,
  shouldEmitHreflang,
} from "@/lib/seo/seo-utils";

import { ogImagePath } from "@/app/lib/ogImage";

export interface RegionPageMetadataInput {
  region: RegionCode;
  /** Global marketing path: `/ `, ` / pricing`, ` / faq`, … */
  globalPath: string;
  title: string;
  description: string;
  origin?: string;
  robots?: Metadata["robots"];
  siteName?: string;
  openGraphLocale?: string;
}

/**
 * Build Next.js `Metadata` for any geo-targeted or global marketing route.
 * Single entry point for canonical, hreflang, Open Graph, and Twitter tags.
 */
export function buildRegionPageMetadata(input: RegionPageMetadataInput): Metadata {
  const {
    region,
    globalPath,
    title,
    description,
    origin,
    siteName = SEO_SITE_NAME,
    openGraphLocale,
  } = input;

  const urlOptions = origin ? { origin } : undefined;
  const { absoluteUrl: canonical } = buildCanonicalUrl(region, globalPath, urlOptions);
  const languages = shouldEmitHreflang(region, globalPath)
    ? buildLanguageAlternates(globalPath, urlOptions)
    : undefined;
  const ogLocale =
    openGraphLocale ??
    (region !== "global"
      ? getOpenGraphLocaleForRegion(region as SeoIndexableRegion)
      : getOpenGraphLocaleForRegion("global"));

  const robots = input.robots ?? getDefaultRobotsForRoute(region, globalPath);

  return {
    metadataBase: new URL(resolveSeoOrigin(origin)),
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName,
      images: [
        {
          url: ogImagePath,
          width: 1200,
          height: 630,
          alt: `${siteName} - Generate Pine Script strategies with AI`,
        },
      ],
      ...(ogLocale ? { locale: ogLocale } : {}),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImagePath],
    },
    alternates: {
      canonical,
      ...(languages ? { languages } : {}),
    },
    robots,
  };
}

/** Root site home metadata (`/ `). */
export function buildRootSiteMetadata(
  title: string,
  description: string,
  origin?: string,
): Metadata {
  return buildRegionPageMetadata({
    region: "global",
    globalPath: "/",
    title,
    description,
    origin,
  });
}

/** Convenience for regional layout `fallbackMetadata` blocks. */
export function createRegionPageMetadataFallback(
  input: RegionPageMetadataInput,
): Metadata {
  return buildRegionPageMetadata(input);
}

/** Open Graph + Twitter URL helper (matches canonical). */
export function buildSocialUrls(
  region: RegionCode,
  globalPath: string,
  origin?: string,
): { canonical: string; openGraph: string; twitter: string } {
  const { absoluteUrl } = buildCanonicalUrl(region, globalPath, origin ? { origin } : undefined);
  return {
    canonical: absoluteUrl,
    openGraph: absoluteUrl,
    twitter: absoluteUrl,
  };
}

/** Sitemap entry alternates payload. */
export function buildSitemapAlternates(
  globalPath: string,
  origin?: string,
): { canonical: string; languages: Record<string, string> } {
  const path = globalPath === "" ? "/" : globalPath;
  return {
    canonical: buildAbsoluteUrl(path, origin ? { origin } : undefined),
    languages: buildLanguageAlternates(path, origin ? { origin } : undefined),
  };
}
