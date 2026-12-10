import { getContactCmsWithMeta } from "@/lib/cms/load-contact";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import {
  getContactFallbackSeo,
  normalizeRegionFromCmsLocale,
} from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";
import PageSchema from "@/app/components/seo/PageSchema";
import ContactPageContent, {
  type ContactPageCmsContent,
} from "./ContactPageContent";
import { regions, type RegionCode } from "@/config/regions";

interface GeoContactPageProps {
  cmsLocale: string;
}

export default async function GeoContactPage({
  cmsLocale,
}: GeoContactPageProps) {
  const region = normalizeRegionFromCmsLocale(cmsLocale);
  const fallbackSeo = getContactFallbackSeo(region);

  const [{ payload: cmsCt, meta: contactMeta }, seo] = await Promise.all([
    getContactCmsWithMeta(cmsLocale),
    // Global `/help-center/contact-us` renders static fallback metadata (N27 is out of scope);
    // regional contact layouts merge `cms_route_seo` overrides onto their fallback metadata.
    region === "global"
      ? Promise.resolve(fallbackSeo)
      : resolveRouteSeoText(`/${region}/contact-us`, fallbackSeo),
  ]);

  const regionName =
    (cmsLocale in regions && regions[cmsLocale as RegionCode]?.name) || "";

  let heroTitle = cmsCt?.heroTitle?.trim();
  if (!heroTitle || heroTitle.toLowerCase() === "contact us" || heroTitle === "اتصل بنا") {
    heroTitle = regionName ? `Contact PineGen AI - ${regionName}` : (heroTitle || "Contact Us");
  } else if (regionName && !heroTitle.includes(regionName)) {
    heroTitle = `${heroTitle} – ${regionName}`;
  }

  // Sort to match `ContactFaqSection.tsx` display order so schema questions mirror the visible UI.
  const faqItems = (cmsCt?.faqItems ?? [])
    .filter((item) => item.isVisible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const helpTopics = (cmsCt?.helpTopics ?? []).filter(
    (item) => item.isVisible !== false,
  );
  const contactOptions = (cmsCt?.contactOptions ?? []).filter(
    (item) => item.isVisible !== false,
  );

  const cms: ContactPageCmsContent = {
    heroTitle,
    heroSubtitle: cmsCt?.heroSubtitle,
    helpTopicsTitle: cmsCt?.helpTopicsTitle,
    helpTopicsDescription: cmsCt?.helpTopicsDescription,
    helpTopics: helpTopics.length ? helpTopics : undefined,
    contactOptionsTitle: cmsCt?.contactOptionsTitle,
    contactOptionsDescription: cmsCt?.contactOptionsDescription,
    contactOptions: contactOptions.length ? contactOptions : undefined,
    messageDetailsTitle: cmsCt?.messageDetailsTitle,
    messageDetailsBody: cmsCt?.messageDetailsBody,
    messageDetailsListTitle: cmsCt?.messageDetailsListTitle,
    messageDetailsItems: cmsCt?.messageDetailsItems,
    feedbackTitle: cmsCt?.feedbackTitle,
    feedbackBody: cmsCt?.feedbackBody,
    beforeContactTitle: cmsCt?.beforeContactTitle,
    beforeContactBody: cmsCt?.beforeContactBody,
    hereToHelpTitle: cmsCt?.hereToHelpTitle,
    hereToHelpBody: cmsCt?.hereToHelpBody,
    faqTitle: cmsCt?.faqTitle,
    faqItems: faqItems.length ? faqItems : undefined,
    stillNeedHelpTitle: cmsCt?.stillNeedHelpTitle,
    stillNeedHelpDescription: cmsCt?.stillNeedHelpDescription,
    stillNeedHelpButtonLabel: cmsCt?.stillNeedHelpButtonLabel,
  };

  const platform = getSchemaPlatform();
  const canonicalUrl = platform.services.canonicalUrl.build(
    region,
    "/help-center/contact-us",
  );
  const faq = await platform.services.faq.resolve({
    set: "contact",
    region,
    rawItems: faqItems,
    servedLocale: contactMeta.servedLocale,
  });

  return (
    <div className="min-h-screen bg-[#191919]">
      <PageSchema
        input={{
          template: "contact",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region,
            servedLocale: contactMeta.servedLocale,
          },
          faq,
        }}
      />
      <ContactPageContent cms={cms} />
    </div>
  );
}
