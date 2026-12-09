import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "pl",
  globalPath: "/help-center/user-manual",
  title: "User Manual | PineGen AI (Poland)",
  description: "Learn how to use PineGen AI with our comprehensive user manual for Poland users.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/pl/user-manual", fallbackMetadata);
}

export default function UserManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
