import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("pl", "/pl");
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="pl" mode="locale" />;
}
