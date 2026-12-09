import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "uk",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ | Your Pine Script AI Questions Answered",
  description: "How PineGen AI works, pricing and plans, credits, privacy, Pine Script v6 and building TradingView strategies with AI.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/uk/frequently-asked-questions", fallbackMetadata);
}

export default function UKFaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
