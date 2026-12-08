import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function AuManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="au" params={params} />;
}
