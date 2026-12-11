import type { RegionCode } from "@/config/regions";
import { resolveFeaturesFallbackSeo } from "@/lib/cms/build-features-metadata";
import { getFeaturesCmsWithMeta } from "@/lib/cms/load-features";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import { serializeForClient } from "@/lib/serializeForClient";
import PageSchema from "@/app/components/seo/PageSchema";
import { getSchemaPlatform } from "@/lib/schema";
import { FeaturesPageClient } from "./FeaturesPageClient";

function featuresRegionFromCmsLocale(cmsLocale: string): RegionCode {
  const loc = cmsLocale.trim().toLowerCase();
  return loc === "en" ? "global" : (loc as RegionCode);
}

function defaultFeaturesRoutePath(region: RegionCode): string {
  return region === "global" ? "/features" : `/${region}/features`;
}

/**
 * Shared server component for all 15 Features routes (`/features` + 14 regional copies).
 * Loads the features CMS payload once and feeds both `FeaturesPageClient` and `PageSchema`
 * (`template: "features"`) from the same payload (spec: Phase 6 item 3 · D10 · N2 · S27).
 */
export async function FeaturesPageWithCms({
  cmsLocale = "en",
}: {
  cmsLocale?: string;
}) {
  const platform = getSchemaPlatform();
  const region = featuresRegionFromCmsLocale(cmsLocale);
  const routePath = defaultFeaturesRoutePath(region);

  const { payload: cmsData, meta } = await getFeaturesCmsWithMeta(cmsLocale);
  const featuresContent = platform.services.features.fromPayload(cmsData, meta);

  const fallbackSeo = resolveFeaturesFallbackSeo(cmsLocale, cmsData);
  const seoText = await resolveRouteSeoText(routePath, fallbackSeo);
  // Build from the route's own canonical path (matching `buildFeaturesMetadata`), not
  // `getRegionPath`, which still maps us/uk/au/sg `/features` back to global `/features`.
  const canonicalUrl = platform.services.ids.absolute(routePath);

  const cmsDataForClient = cmsData ? serializeForClient(cmsData) : {};

  return (
    <>
      <PageSchema
        input={{
          template: "features",
          page: {
            canonicalUrl,
            title: seoText.title,
            description: seoText.description,
            region,
            servedLocale: meta.servedLocale,
            dateModified: meta.updatedAt,
          },
          heading: featuresContent.h1,
          sections: featuresContent.sections,
          featureList: featuresContent.featureList,
        }}
      />
      <FeaturesPageClient cmsData={cmsDataForClient} />
    </>
  );
}
