import { normalizeCmsLocale } from "@/lib/cms/cms-loader-meta";
import { faqCmsPayloadToFaqData } from "@/lib/cms/faq-cms-transform";
import { getFaqCmsWithMeta } from "@/lib/cms/load-faq";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import {
  getFaqHubFallbackSeo,
  normalizeRegionFromCmsLocale,
} from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";
import PageSchema from "@/app/components/seo/PageSchema";
import FAQPageContent from "./FAQPageContent";
import { regions, type RegionCode } from "@/config/regions";

export interface GeoFaqPageProps {
  cmsLocale: string;
  regionLabel?: string;
}

function contactPathForLocale(locale: string): string {
  const loc = locale.trim().toLowerCase();
  if (!loc || loc === "en") return "/help-center/contact-us";
  return `/${loc}/contact-us`;
}

/**
 * GEO-aware FAQ page - content from Supabase CMS per country.
 */
export default async function GeoFaqPage({ cmsLocale }: GeoFaqPageProps) {
  const region = normalizeRegionFromCmsLocale(cmsLocale);
  const requestedLocale = normalizeCmsLocale(cmsLocale);
  const routePath =
    region === "global"
      ? "/help-center/frequently-asked-questions"
      : `/${region}/frequently-asked-questions`;

  const [loadedFaq, seo] = await Promise.all([
    getFaqCmsWithMeta(requestedLocale),
    resolveRouteSeoText(routePath, getFaqHubFallbackSeo(region)),
  ]);

  const cmsMeta = loadedFaq.payload;
  let faqData = faqCmsPayloadToFaqData(loadedFaq.payload);
  let faqServedLocale = loadedFaq.meta.servedLocale;

  if (!faqData && requestedLocale !== "en") {
    const fallback = await getFaqCmsWithMeta("en");
    const fallbackData = faqCmsPayloadToFaqData(fallback.payload);
    if (fallbackData) {
      faqData = fallbackData;
      faqServedLocale = fallback.meta.servedLocale;
    }
  }

  const regionName =
    (cmsLocale in regions && regions[cmsLocale as RegionCode]?.name) || "";
  let resolvedH1 = cmsMeta?.h1?.trim();
  if (!resolvedH1 || resolvedH1.toLowerCase() === "faq") {
    resolvedH1 = regionName ? `Frequently Asked Questions - ${regionName}` : "FAQ";
  } else if (regionName && !resolvedH1.includes(regionName)) {
    resolvedH1 = `${resolvedH1} – ${regionName}`;
  }

  const platform = getSchemaPlatform();
  const canonicalUrl = platform.services.canonicalUrl.build(
    region,
    "/help-center/frequently-asked-questions",
  );
  const faq = await platform.services.faq.resolve({
    set: "hub",
    region,
    hubData: faqData,
    servedLocale: faqServedLocale,
  });

  return (
    <>
      <PageSchema
        input={{
          template: "faqHub",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region,
            servedLocale: faq.servedLocale,
          },
          faq,
        }}
      />
      <FAQPageContent
        initialData={faqData ?? undefined}
        cmsLocale={cmsLocale}
        pageTitle={resolvedH1}
        introText={cmsMeta?.introText}
        introLinkLabel={cmsMeta?.introLinkLabel}
        introLinkHref={cmsMeta?.introLinkHref}
        contactHref={contactPathForLocale(cmsLocale)}
        contactCtaTitle={cmsMeta?.contactCtaTitle}
        contactCtaDescription={cmsMeta?.contactCtaDescription}
        contactCtaButtonLabel={cmsMeta?.contactCtaButtonLabel}
        startBuildingSectionTitle={cmsMeta?.startBuildingSectionTitle}
        startBuildingSectionDescription={
          cmsMeta?.startBuildingSectionDescription
        }
        startBuildingSectionCtaText={cmsMeta?.startBuildingSectionCtaText}
      />
    </>
  );
}
