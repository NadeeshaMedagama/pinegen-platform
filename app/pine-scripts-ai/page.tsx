import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

const PINE_SCRIPTS_AI_PATH = "/pine-scripts-ai";

export async function generateMetadata(): Promise<Metadata> {
  // Canonicalize to the homepage as per SEO audit decision
  return buildHomeMetadata("en", PINE_SCRIPTS_AI_PATH, "/");
}

export default async function PineScriptsAiHome() {
  // Redirecting alias route: emits site-wide schema only, never a page graph (A2 rule 14).
  return <HomeLandingWithCms cmsLocale="en" mode="en-root" disablePageSchema />;
}
