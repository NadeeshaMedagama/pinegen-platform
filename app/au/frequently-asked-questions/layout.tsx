import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "au",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ | Pine Script AI Questions Australia",
  description: "Got questions about PineGen? Find answers on Pine Script AI generation, TradingView compatibility, v6 support, pricing.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/au/frequently-asked-questions", fallbackMetadata);
}

export default function AUFaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
