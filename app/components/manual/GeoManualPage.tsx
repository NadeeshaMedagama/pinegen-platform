import {
  DEFAULT_MANUAL_CATEGORY_ID,
  getDefaultArticleForCategory,
  manualBasePathForCmsLocale,
  type ManualArticleId,
  type ManualCategoryId,
} from "@/app/lib/manualRouting";
import { fetchManualFromCms } from "@/lib/manual";
import ManualPageContent from "./ManualPageContent";

interface GeoManualPageProps {
  cmsLocale: string;
}

function initialSectionForCategory(
  cmsData: Awaited<ReturnType<typeof fetchManualFromCms>>,
  categoryId: ManualCategoryId,
): ManualArticleId {
  const group = cmsData?.navGroups.find((g) => g.id === categoryId);
  const firstSlug = group?.pages[0]?.slug;
  if (firstSlug && /^[a-zA-Z0-9_-]+$/.test(firstSlug)) {
    return firstSlug as ManualArticleId;
  }
  return getDefaultArticleForCategory(categoryId);
}

/**
 * GEO-aware Manual page - content from Supabase CMS per country.
 */
export default async function GeoManualPage({ cmsLocale }: GeoManualPageProps) {
  const cmsData = await fetchManualFromCms(cmsLocale);
  const activeCategoryId = DEFAULT_MANUAL_CATEGORY_ID;
  const initialSection = initialSectionForCategory(cmsData, activeCategoryId);
  const manualBasePath = manualBasePathForCmsLocale(cmsLocale);

  return (
    <ManualPageContent
      cmsData={cmsData}
      cmsLocale={cmsLocale}
      activeCategoryId={activeCategoryId}
      initialSection={initialSection}
      manualBasePath={manualBasePath}
    />
  );
}
