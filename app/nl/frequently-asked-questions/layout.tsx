import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "nl",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ - Common Questions About Pine Script AI in Netherlands",
  description: "Find answers to questions related to PineGen AI in Netherlands. Learn about Pine Script generation, pricing and policies.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/nl/frequently-asked-questions", fallbackMetadata);
}

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
