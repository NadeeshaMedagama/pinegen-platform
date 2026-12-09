import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sg",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ | Pine Script AI Generator for TradingView",
  description: "Answers to common PineGen AI questions on generating Pine Script for TradingView.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sg/frequently-asked-questions", fallbackMetadata);
}

export default function SGFaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
