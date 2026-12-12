import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { ogImagePath } from "@/app/lib/ogImage";
import { getFeaturesCms } from "@/lib/cms/load-features";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import type { FeaturesCmsPayload } from "@/lib/cms/types";
import {
  buildLanguageAlternates,
  getOpenGraphLocaleForRegion,
} from "@/lib/seo";
import { regions, type RegionCode } from "@/config/regions";

export const DEFAULT_FEATURES_META_TITLE = "PineGen AI Features";
export const DEFAULT_FEATURES_META_DESCRIPTION =
  "Explore the features of PineGen AI.";

export function resolveFeaturesFallbackSeo(
  cmsLocale: string,
  cmsData: Partial<FeaturesCmsPayload> | null | undefined,
): { title: string; description: string } {
  const regionName =
    (cmsLocale in regions && regions[cmsLocale as RegionCode]?.name) || "";

  let title = cmsData?.metaTitle?.trim();
  if (!title) {
    title = regionName
      ? `${DEFAULT_FEATURES_META_TITLE} | ${regionName}`
      : DEFAULT_FEATURES_META_TITLE;
  } else if (regionName && !title.includes(regionName)) {
    title = `${title} | ${regionName}`;
  }

  const description =
    cmsData?.metaDescription?.trim() && cmsData.metaDescription.trim().length > 0
      ? cmsData.metaDescription.trim()
      : DEFAULT_FEATURES_META_DESCRIPTION;

  return { title, description };
}

export async function buildFeaturesMetadata(
  cmsLocale: string = "en",
  routePath: string = "/features",
): Promise<Metadata> {
  const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const cmsData = await getFeaturesCms(cmsLocale);
  const { title, description } = resolveFeaturesFallbackSeo(cmsLocale, cmsData);

  const normalizedPath = routePath.startsWith("/")
    ? routePath
    : `/${routePath}`;
  const canonicalUrl = `${domain}${normalizedPath}`;
  const ogLocale =
    cmsLocale in regions && cmsLocale !== "global"
      ? getOpenGraphLocaleForRegion(cmsLocale as Exclude<RegionCode, "global">)
      : getOpenGraphLocaleForRegion("global");

  const base: Metadata = {
    title,
    description,
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "PineGen AI",
      type: "website",
      images: [
        {
          url: ogImagePath,
          width: 1200,
          height: 630,
          alt: "PineGen AI - Generate Pine Script strategies with AI",
        },
      ],
      ...(ogLocale ? { locale: ogLocale } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImagePath],
    },
    alternates: {
      canonical: canonicalUrl,
      languages: buildLanguageAlternates("/features", { origin: domain }),
    },
  };

  return mergeRouteSeoOntoMetadata(routePath, base);
}
