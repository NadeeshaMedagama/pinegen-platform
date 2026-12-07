import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";
import { defaultHomeCanonicalPath } from "@/lib/cms/seo-defaults";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("hi", defaultHomeCanonicalPath("hi"));
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="hi" mode="locale" />;
}
