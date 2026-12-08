import type { Metadata } from "next";
import {
  buildHomeMetadata,
  HomeLandingWithCms,
} from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("nl", "/nl");
}

export default async function Home() {
  return <HomeLandingWithCms cmsLocale="nl" mode="locale" />;
}
