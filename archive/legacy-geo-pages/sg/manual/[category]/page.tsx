import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function SgManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="sg" params={params} />;
}
