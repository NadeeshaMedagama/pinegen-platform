import ManualPageClient from "./ManualPageClient";
import ManualPageContent from "./ManualPageContent";
import PageSchema from "@/app/components/seo/PageSchema";
import { normalizeCmsLocale } from "@/lib/cms/cms-loader-meta";
import { getManualCmsWithMeta } from "@/lib/cms/load-manual";
import { manualCmsPayloadToView } from "@/lib/cms/manual-cms-transform";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import {
  getUserManualFallbackSeo,
  normalizeRegionFromCmsLocale,
  normalizeSchemaIsoDate,
} from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";
import {
  DEFAULT_MANUAL_CATEGORY_ID,
  getDefaultArticleForCategory,
  manualBasePathForCmsLocale,
} from "@/app/lib/manualRouting";

type ManualCategoryRouteProps = {
  cmsLocale?: string;
};

export default async function ManualCategoryRoute({
  cmsLocale = "en",
}: ManualCategoryRouteProps) {
  const region = normalizeRegionFromCmsLocale(cmsLocale);
  const requestedLocale = normalizeCmsLocale(cmsLocale);
  const manualBasePath = manualBasePathForCmsLocale(cmsLocale);
  const fallbackSeo = getUserManualFallbackSeo(region);

  const [first, seo] = await Promise.all([
    getManualCmsWithMeta(requestedLocale),
    // `/us/user-manual` emits static metadata directly in `app/us/user-manual/page.tsx`;
    // the global and other 10 regional manual layouts merge `cms_route_seo` overrides.
    region === "us"
      ? Promise.resolve(fallbackSeo)
      : resolveRouteSeoText(manualBasePath, fallbackSeo),
  ]);

  let cmsData = manualCmsPayloadToView(first.payload);
  let resolvedPayload = first.payload;
  let resolvedMeta = first.meta;

  if (!cmsData && requestedLocale !== "en") {
    const fallback = await getManualCmsWithMeta("en");
    const fbData = manualCmsPayloadToView(fallback.payload);
    if (fbData) {
      cmsData = fbData;
      resolvedPayload = fallback.payload;
      resolvedMeta = {
        requestedLocale,
        servedLocale: fallback.meta.servedLocale,
        publishedAt: fallback.meta.publishedAt,
        updatedAt: fallback.meta.updatedAt,
        isFallback: true,
      };
    }
  }

  const platform = getSchemaPlatform();
  const manualContent = platform.services.manual.fromPayload(
    resolvedPayload,
    resolvedMeta,
  );
  const canonicalUrl = platform.services.canonicalUrl.build(
    region,
    "/help-center/user-manual",
  );
  const breadcrumbLabel =
    region === "fr" && manualContent.servedLocale === "fr"
      ? manualContent.h1
      : undefined;

  const categoryId = DEFAULT_MANUAL_CATEGORY_ID;
  const sectionId = getDefaultArticleForCategory(categoryId);

  return (
    <>
      <PageSchema
        input={{
          template: "userManual",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region,
            servedLocale: manualContent.servedLocale,
            dateModified: normalizeSchemaIsoDate(manualContent.updatedAt),
          },
          headline: manualContent.h1,
          manualDescription: seo.description,
          datePublished: normalizeSchemaIsoDate(manualContent.publishedAt),
          breadcrumbLabel,
        }}
      />
      {cmsData?.navGroups?.length ? (
        <ManualPageContent
          cmsData={cmsData}
          cmsLocale={cmsLocale}
          activeCategoryId={categoryId}
          initialSection={sectionId}
          manualBasePath={manualBasePath}
        />
      ) : (
        <ManualPageClient
          activeCategoryId={categoryId}
          initialSection={sectionId}
        />
      )}
    </>
  );
}
