import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function ArManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="ar" params={params} />;
}
