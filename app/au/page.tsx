import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("au", "/au");
}

export default async function AUHome() {
  return <HomeLandingWithCms cmsLocale="au" mode="locale" />;
}
