import FAQPageContent from "@/app/components/faq/FAQPageContent";
import PageSchema from "@/app/components/seo/PageSchema";
import { faqCmsPayloadToFaqData } from "@/lib/cms/faq-cms-transform";
import { getFaqCmsWithMeta } from "@/lib/cms/load-faq";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import { getFaqHubFallbackSeo } from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";

// Ensure FAQ is always fetched at request time (like policy pages), not statically generated with empty data
export const dynamic = "force-dynamic";

export default async function FAQPage() {
  const [loadedFaq, seo] = await Promise.all([
    getFaqCmsWithMeta("en"),
    resolveRouteSeoText(
      "/help-center/frequently-asked-questions",
      getFaqHubFallbackSeo("global"),
    ),
  ]);

  const cmsMeta = loadedFaq.payload;
  const faqData = faqCmsPayloadToFaqData(loadedFaq.payload);
  const platform = getSchemaPlatform();
  const canonicalUrl = platform.services.canonicalUrl.build(
    "global",
    "/help-center/frequently-asked-questions",
  );
  const faq = await platform.services.faq.resolve({
    set: "hub",
    region: "global",
    hubData: faqData,
    servedLocale: loadedFaq.meta.servedLocale,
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
            region: "global",
            servedLocale: faq.servedLocale,
          },
          faq,
          breadcrumbLabel: "FAQ",
        }}
      />
      <FAQPageContent
        initialData={faqData ?? undefined}
        cmsLocale="en"
        pageTitle={cmsMeta?.h1}
        introText={cmsMeta?.introText}
        introLinkLabel={cmsMeta?.introLinkLabel}
        introLinkHref={cmsMeta?.introLinkHref}
        contactHref="/help-center/contact-us"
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
