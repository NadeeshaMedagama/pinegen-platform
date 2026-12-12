import type { Metadata } from "next";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import getConfig from "@/app/utils/config";
import { regions, type RegionCode } from "@/config/regions";
import { getPricingCms } from "@/lib/cms/load-pricing";
import {
  DEFAULT_PRICING_META_DESCRIPTION,
  DEFAULT_PRICING_META_TITLE,
} from "@/lib/cms/pricing-metadata-defaults";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import type { PricingCmsPayload } from "@/lib/cms/types";
import {
  buildLanguageAlternates,
  getOpenGraphLocaleForRegion,
} from "@/lib/seo";

export function buildPricingFallbackSeo(
  cmsLocale: string,
  cms: Partial<PricingCmsPayload> | null | undefined,
): { title: string; description: string } {
  const regionName =
    (cmsLocale in regions && regions[cmsLocale as RegionCode]?.name) || "";

  let title = cms?.metaTitle?.trim();
  if (!title) {
    title = regionName
      ? `PineGen AI Pricing & Plans | ${regionName}`
      : DEFAULT_PRICING_META_TITLE;
  } else if (regionName && !title.includes(regionName)) {
    title = `${title} | ${regionName}`;
  }

  const description =
    cms?.metaDescription?.trim() && cms.metaDescription.trim().length > 0
      ? cms.metaDescription.trim()
      : DEFAULT_PRICING_META_DESCRIPTION;

  return { title, description };
}

export async function buildPricingMetadata(
  cmsLocale: string,
  /** e.g. `/pricing`, `/fr/pricing` - canonical + OG URL follow this path (not editable in CMS). */
  routePath: string,
): Promise<Metadata> {
  const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const cms = await getPricingCms(cmsLocale);
  const { title, description } = buildPricingFallbackSeo(cmsLocale, cms);
  const normalizedPath = routePath.startsWith("/")
    ? routePath
    : `/${routePath}`;
  const canonicalUrl = `${domain}${normalizedPath}`;
  const ogLocale =
    cmsLocale in regions && cmsLocale !== "global"
      ? getOpenGraphLocaleForRegion(cmsLocale as Exclude<RegionCode, "global">)
      : getOpenGraphLocaleForRegion("global");

  const base: Metadata = withDefaultSocialImages(
    {
      title,
      description,
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: "PineGen AI",
        type: "website",
        ...(ogLocale ? { locale: ogLocale } : {}),
      },
      twitter: { card: "summary_large_image", title, description },
      alternates: {
        canonical: canonicalUrl,
        languages: buildLanguageAlternates("/pricing", { origin: domain }),
      },
    },
    { origin: domain, alt: title },
  );
  return mergeRouteSeoOntoMetadata(routePath, base);
}
