import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "za",
  globalPath: "/pricing",
  title: "PineGen AI Pricing & Plans | Pine Script AI Generator in South Africa",
  description: "Explore PineGen AI pricing plans for Pine Script AI generation in South Africa. Compare plans, features, and subscriptions to build and backtest Pine Script code.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/za/pricing", fallbackMetadata);
}

export default async function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
