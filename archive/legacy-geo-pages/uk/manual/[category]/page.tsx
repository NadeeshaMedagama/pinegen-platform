import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function UkManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="uk" params={params} />;
}
