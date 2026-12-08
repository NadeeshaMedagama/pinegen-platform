import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("ca", "/ca");
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="ca" mode="locale" />;
}
