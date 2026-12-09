import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "sa",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ - Common Questions About Pine Script AI in Saudi Arabia",
  description: "Find answers to questions related to PineGen AI in Saudi Arabia. Learn about Pine Script generation, pricing and policies.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sa/frequently-asked-questions", fallbackMetadata);
}

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
