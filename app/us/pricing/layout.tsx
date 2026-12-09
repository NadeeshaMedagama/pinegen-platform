import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "us",
  globalPath: "/pricing",
  title: "PineGen AI | Pine Script AI Generator Pricing Plans",
  description: "Explore PineGen AI pricing plans for Pine Script AI generation. Compare plans, features, and subscriptions to build and backtest Pine Script code.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/pricing", fallbackMetadata);
}

export default function UsPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
