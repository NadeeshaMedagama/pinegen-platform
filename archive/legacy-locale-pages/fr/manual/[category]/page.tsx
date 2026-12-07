import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function FrManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="fr" params={params} />;
}
