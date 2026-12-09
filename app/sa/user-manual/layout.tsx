import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sa",
  globalPath: "/help-center/user-manual",
  title: "User Manual | PineGen AI (Saudi Arabia)",
  description: "Learn how to use PineGen AI with our comprehensive user manual for Saudi Arabia users.",
  origin: getConfig().MAIN_DOMAIN,
  openGraphLocale: "en_US",
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sa/user-manual", fallbackMetadata);
}

export default function UserManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
