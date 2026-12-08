import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("uk", "/uk");
}

export default async function UKHome() {
  return <HomeLandingWithCms cmsLocale="uk" mode="locale" />;
}
