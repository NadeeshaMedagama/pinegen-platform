import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title =
  "TradingView Pine Script AI Generator Australia | PineGen AI";
const description =
  "Pine Script AI built for AUD/USD, ASX 200 & AEST sessions. Error-free, v6-compatible, compiler-validated.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "au",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/au", fallbackMetadata);
}

export default function AURootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
    </>
  );
}
