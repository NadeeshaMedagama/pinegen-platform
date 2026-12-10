import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "au",
  globalPath: "/help-center/contact-us",
  title: "Contact PineGen AI Australia | Pine Script AI Support",
  description: "Need help with Pine Script AI? Contact PineGen AI. Support for Australian Pine Script users.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/au/contact-us", fallbackMetadata);
}

export default function AUContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
