import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("sg", "/sg");
}

export default async function SGHome() {
  return <HomeLandingWithCms cmsLocale="sg" mode="locale" />;
}
