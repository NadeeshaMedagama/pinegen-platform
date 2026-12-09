import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

export const dynamic = "force-dynamic";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "us",
  globalPath: "/help-center/frequently-asked-questions",
  title: "PineGen AI FAQ - Common Questions About Pine Script AI",
  description: "Find answers to questions related to PineGen AI. Learn about Pine Script generation, pricing and privacy policies.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/frequently-asked-questions", fallbackMetadata);
}

export default function USFaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
