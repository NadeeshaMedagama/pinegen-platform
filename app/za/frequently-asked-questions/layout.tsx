import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "za",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ - Common Questions About Pine Script AI in South Africa",
  description: "Find answers to questions related to PineGen AI in South Africa. Learn about Pine Script generation, pricing and policies.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/za/frequently-asked-questions", fallbackMetadata);
}

export default function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
