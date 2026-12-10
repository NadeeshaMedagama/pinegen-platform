import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { getHomeCms, getHomeCmsWithMeta } from "@/lib/cms/load-home";
import { getPricingCms } from "@/lib/cms/load-pricing";
import {
  DEFAULT_HOME_META_DESCRIPTION,
  DEFAULT_HOME_META_TITLE,
} from "@/lib/cms/home-metadata-defaults";
import {
  mergeRouteSeoOntoMetadata,
  resolveRouteSeoText,
} from "@/lib/cms/route-metadata";
import { LandingCmsProvider } from "@/app/contexts/LandingCmsContext";
import { PricingCmsProvider } from "@/app/contexts/PricingCmsContext";
import { serializeForClient } from "@/lib/serializeForClient";
import type { RegionCode } from "@/config/regions";
import { buildRegionPageMetadata } from "@/lib/seo";
import { defaultHomeCanonicalPath } from "@/lib/cms/seo-defaults";
import PageSchema from "@/app/components/seo/PageSchema";
import { getSchemaPlatform } from "@/lib/schema";
import LandingHomePageClient from "./LandingHomePageClient";

function homeRegionFromCmsLocale(cmsLocale: string): RegionCode {
  const loc = cmsLocale.trim().toLowerCase();
  return loc === "en" ? "global" : (loc as RegionCode);
}

export async function buildHomeMetadata(
  cmsLocale: string,
  /** URL path for this locale’s home route (canonical + OG URL come from the route, not CMS). */
  routePath: string,
  canonicalGlobalPath = "/",
): Promise<Metadata> {
  const domain = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const cms = await getHomeCms(cmsLocale);
  const title =
    cms?.metaTitle?.trim() && cms.metaTitle.trim().length > 0
      ? cms.metaTitle.trim()
      : DEFAULT_HOME_META_TITLE;
  const description =
    cms?.metaDescription?.trim() && cms.metaDescription.trim().length > 0
      ? cms.metaDescription.trim()
      : DEFAULT_HOME_META_DESCRIPTION;

  const base = buildRegionPageMetadata({
    region: homeRegionFromCmsLocale(cmsLocale),
    globalPath: canonicalGlobalPath,
    title,
    description,
    origin: domain,
  });

  return mergeRouteSeoOntoMetadata(routePath, base);
}

export async function HomeLandingWithCms({
  cmsLocale,
  mode,
  disablePageSchema = false,
}: {
  cmsLocale: string;
  mode: "en-root" | "locale";
  disablePageSchema?: boolean;
}) {
  const platform = getSchemaPlatform();
  const region = homeRegionFromCmsLocale(cmsLocale);
  const pagePath = defaultHomeCanonicalPath(cmsLocale);

  const [{ payload: homeCms, meta: homeMeta }, pricingCms, currencyCtx] =
    await Promise.all([
      getHomeCmsWithMeta(cmsLocale),
      getPricingCms(cmsLocale),
      platform.services.currencyContext.forRegion(region),
    ]);

  const effectivePricingCms =
    cmsLocale.trim().toLowerCase() === "ar"
      ? {
          ...(pricingCms ?? {}),
          planOverrides: homeCms?.planOverrides ?? pricingCms?.planOverrides,
        }
      : pricingCms;

  const faq = await platform.services.faq.resolve({
    set: "home",
    region,
    rawItems: homeCms?.faqs ?? [],
    servedLocale: homeMeta.servedLocale,
  });

  const faqItemsForClient = faq.items.map((item) => ({
    question: item.question,
    answer: item.answer,
  }));

  const homeCmsForClient = homeCms ? serializeForClient(homeCms) : null;
  const pricingCmsForClient = effectivePricingCms
    ? serializeForClient(effectivePricingCms)
    : null;
  const currencyCtxForClient = currencyCtx
    ? serializeForClient(currencyCtx)
    : null;

  let pageSchemaElement: React.ReactNode = null;
  if (!disablePageSchema) {
    const fallbackTitle =
      homeCms?.metaTitle?.trim() && homeCms.metaTitle.trim().length > 0
        ? homeCms.metaTitle.trim()
        : DEFAULT_HOME_META_TITLE;
    const fallbackDescription =
      homeCms?.metaDescription?.trim() && homeCms.metaDescription.trim().length > 0
        ? homeCms.metaDescription.trim()
        : DEFAULT_HOME_META_DESCRIPTION;
    const seoText = await resolveRouteSeoText(pagePath, {
      title: fallbackTitle,
      description: fallbackDescription,
    });
    const canonicalUrl = platform.services.canonicalUrl.build(region, "/");
    const plans = platform.services.planCatalog.resolveAvailablePlans(region, {
      homePlanOverrides: homeCms?.planOverrides,
      pricingPlanOverrides: pricingCms?.planOverrides,
    });

    pageSchemaElement = (
      <PageSchema
        input={{
          template: "home",
          page: {
            canonicalUrl,
            title: seoText.title,
            description: seoText.description,
            region,
            servedLocale: homeMeta.servedLocale,
            dateModified: homeMeta.updatedAt,
          },
          currencyContext: currencyCtx,
          plans,
          faq,
        }}
      />
    );
  }

  return (
    <>
      {pageSchemaElement}
      <LandingCmsProvider value={homeCmsForClient}>
        <PricingCmsProvider value={pricingCmsForClient}>
          <LandingHomePageClient
            mode={mode}
            pricingCurrencyContext={currencyCtxForClient}
            faqItems={faqItemsForClient}
          />
        </PricingCmsProvider>
      </LandingCmsProvider>
    </>
  );
}
