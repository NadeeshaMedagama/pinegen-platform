import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";
import { defaultHomeCanonicalPath } from "@/lib/cms/seo-defaults";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("us", defaultHomeCanonicalPath("us"));
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="us" mode="locale" />;
}
