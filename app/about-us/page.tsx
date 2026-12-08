import AboutUsPageClient from "@/app/components/about/AboutUsPageClient";
import PageSchema from "@/app/components/seo/PageSchema";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import { ABOUT_PAGE_FALLBACK_SEO } from "@/lib/cms/support-route-seo-defaults";
import { getSchemaPlatform } from "@/lib/schema";

export default async function AboutUsPage() {
  const seo = await resolveRouteSeoText("/about-us", ABOUT_PAGE_FALLBACK_SEO);
  const canonicalUrl = getSchemaPlatform().services.canonicalUrl.build(
    "global",
    "/about-us",
  );

  return (
    <>
      <PageSchema
        input={{
          template: "about",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region: "global",
          },
          breadcrumbLabel: "About us",
        }}
      />
      <AboutUsPageClient />
    </>
  );
}
