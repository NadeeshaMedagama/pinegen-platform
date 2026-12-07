import React, { Suspense } from "react";
import { getPricingCmsWithMeta } from "@/lib/cms/load-pricing";
import {
  buildPricingFallbackSeo,
  buildPricingMetadata,
} from "@/lib/cms/build-pricing-metadata";
import {
  DEFAULT_PRICING_META_DESCRIPTION,
  DEFAULT_PRICING_META_TITLE,
} from "@/lib/cms/pricing-metadata-defaults";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import { PricingCmsProvider } from "@/app/contexts/PricingCmsContext";
import { serializeForClient } from "@/lib/serializeForClient";
import { defaultPricingCanonicalPath } from "@/lib/cms/seo-defaults";
import PageSchema from "@/app/components/seo/PageSchema";
import { getSchemaPlatform } from "@/lib/schema";
import PricingRouteClient from "./PricingRouteClient";
import PricingSkeleton from "./PricingSkeleton";
import { convertPrice } from "@/lib/currency";
import { type RegionCode } from "@/config/regions";

export type { PricingCurrencyContext } from "./pricingCurrencyContext";
export { buildPricingMetadata };

function pricingRegionFromCmsLocale(cmsLocale: string): RegionCode {
  const loc = cmsLocale.trim().toLowerCase();
  return loc === "en" ? "global" : (loc as RegionCode);
}

function guardGlobalPricingSeoText(
  routePath: string,
  seoText: { title: string; description: string },
): { title: string; description: string } {
  if (routePath !== "/pricing") {
    return seoText;
  }
  const lower = seoText.title.toLowerCase();
  const isHomepageTitle =
    lower.includes("best pine script") && !lower.includes("pricing");
  if (!isHomepageTitle) {
    return seoText;
  }
  return {
    title: DEFAULT_PRICING_META_TITLE,
    description: DEFAULT_PRICING_META_DESCRIPTION,
  };
}

async function PricingPageContent({ cmsLocale }: { cmsLocale: string }) {
  const platform = getSchemaPlatform();
  const region = pricingRegionFromCmsLocale(cmsLocale);
  const pagePath = defaultPricingCanonicalPath(cmsLocale);

  const [{ payload: cms, meta: pricingMeta }, currencyCtx] = await Promise.all([
    getPricingCmsWithMeta(cmsLocale),
    platform.services.currencyContext.forRegion(region),
  ]);

  const faq = await platform.services.faq.resolve({
    set: "pricing",
    region,
    rawItems: cms?.pricingFaqs ?? [],
    servedLocale: pricingMeta.servedLocale,
  });

  const fallbackSeo = buildPricingFallbackSeo(cmsLocale, cms);
  const seoText = guardGlobalPricingSeoText(
    pagePath,
    await resolveRouteSeoText(pagePath, fallbackSeo),
  );
  const canonicalUrl = platform.services.canonicalUrl.build(region, "/pricing");
  const plans = platform.services.planCatalog.resolveAvailablePlans(region, {
    pricingPlanOverrides: cms?.planOverrides,
  });

  const cmsForClient = cms ? serializeForClient(cms) : null;
  const currencyCtxForClient = currencyCtx
    ? serializeForClient(currencyCtx)
    : null;
  const faqItemsForClient = faq.items.map((item) => ({
    question: item.question,
    answer: item.answer,
  }));

  return (
    <>
      <PageSchema
        input={{
          template: "pricing",
          page: {
            canonicalUrl,
            title: seoText.title,
            description: seoText.description,
            region,
            servedLocale: pricingMeta.servedLocale,
            dateModified: pricingMeta.updatedAt,
          },
          currencyContext: currencyCtx,
          plans,
          faq,
        }}
      />
      <PricingCmsProvider value={cmsForClient}>
        <PricingRouteClient
          currencyContext={currencyCtxForClient}
          faqItems={faqItemsForClient}
        />
      </PricingCmsProvider>
    </>
  );
}

export function PricingPageWithCms({ cmsLocale }: { cmsLocale: string }) {
  return (
    <Suspense fallback={<PricingSkeleton />}>
      <PricingPageContent cmsLocale={cmsLocale} />
    </Suspense>
  );
}

export { convertPrice };
