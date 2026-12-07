import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";
import { defaultHomeCanonicalPath } from "@/lib/cms/seo-defaults";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("zh", defaultHomeCanonicalPath("zh"));
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="zh" mode="locale" />;
}
