import { Suspense } from "react";
import PageSchema from "@/app/components/seo/PageSchema";
import {
  RESOURCES_HUB_FALLBACK_SEO,
  toCollectionPostSummaries,
} from "@/app/lib/resourceCollection";
import { fetchResourcesFirstPage } from "@/app/lib/resourceCollection.server";
import ResourcesLoadingSkeleton from "@/app/resources/ResourcesLoadingSkeleton";
import ResourcesPageClient from "@/app/resources/ResourcesPageClient";
import getConfig from "@/app/utils/config";
import { resolveRouteSeoText } from "@/lib/cms/route-metadata";
import { getSchemaPlatform } from "@/lib/schema";

export default async function ResourcesPage() {
  const strapiUrl = getConfig().STRAPI_URL;
  const [initialData, seo] = await Promise.all([
    fetchResourcesFirstPage({ strapiUrl }),
    resolveRouteSeoText("/resources", {
      title: RESOURCES_HUB_FALLBACK_SEO.title,
      description: RESOURCES_HUB_FALLBACK_SEO.description,
    }),
  ]);

  const platform = getSchemaPlatform();
  const canonicalUrl = platform.services.canonicalUrl.build(
    "global",
    "/resources",
  );
  const posts = toCollectionPostSummaries(initialData.firstPagePosts, (path) =>
    platform.services.ids.absolute(path),
  );

  return (
    <>
      <PageSchema
        input={{
          template: "collection",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region: "global",
          },
          posts,
          breadcrumbLabel: "Resources",
        }}
      />
      <Suspense fallback={<ResourcesLoadingSkeleton />}>
        <ResourcesPageClient initialData={initialData} />
      </Suspense>
    </>
  );
}
