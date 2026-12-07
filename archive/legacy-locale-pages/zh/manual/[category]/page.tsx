import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function ZhManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="zh" params={params} />;
}
