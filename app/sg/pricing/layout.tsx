import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sg",
  globalPath: "/pricing",
  title: "PineGen AI Pricing & Plans | Pine Script AI Generator",
  description: "See PineGen AI pricing - free, Pro and Business plans. No coding needed. Start free today.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sg/pricing", fallbackMetadata);
}

export default function SGPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
