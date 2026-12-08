import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";
import { defaultHomeCanonicalPath } from "@/lib/cms/seo-defaults";


export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("en", defaultHomeCanonicalPath("en"));
}

export default async function Home() {


  return (
    <>

      <HomeLandingWithCms cmsLocale="en" mode="en-root" />
    </>
  );
}
