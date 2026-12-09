import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "tr",
  globalPath: "/help-center/user-manual",
  title: "User Manual | PineGen AI (Turkey)",
  description: "Learn how to use PineGen AI with our comprehensive user manual for Turkey users.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/tr/user-manual", fallbackMetadata);
}

export default function UserManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
