import ManualCategoryRoute from "@/app/components/manual/ManualCategoryRoute";

type PageProps = {
  params: Promise<{ category: string }>;
};

export default function HiManualCategoryPage({ params }: PageProps) {
  return <ManualCategoryRoute cmsLocale="hi" params={params} />;
}
