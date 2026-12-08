import type { Metadata } from "next";
import { FeaturesPageWithCms } from "@/app/components/features/FeaturesPageWithCms";
import { buildFeaturesMetadata } from "@/lib/cms/build-features-metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildFeaturesMetadata("sg", "/sg/features");
}

export default async function FeaturesPage() {
  return <FeaturesPageWithCms cmsLocale="sg" />;
}
