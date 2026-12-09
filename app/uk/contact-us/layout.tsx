import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "uk",
  globalPath: "/help-center/contact-us",
  title: "Contact PineGen AI | Get Pine Script Support",
  description: "Got a question or running into an issue with PineGen AI? Chat with our team, email us or book a meeting.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/uk/contact-us", fallbackMetadata);
}

export default function UKContactUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
