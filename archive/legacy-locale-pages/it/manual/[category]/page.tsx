import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function ItManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="it" params={params} />;
}
