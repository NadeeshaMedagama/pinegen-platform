import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";
import { SEO_GCC_ARABIC_ALTERNATE_PATH } from "@/config/seoConfig";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("ar", SEO_GCC_ARABIC_ALTERNATE_PATH);
}

export default async function ArabicPineScriptsAiHome() {
  return <HomeLandingWithCms cmsLocale="ar" mode="locale" />;
}
