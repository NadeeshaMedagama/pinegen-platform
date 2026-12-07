import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function DeManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="de" params={params} />;
}
