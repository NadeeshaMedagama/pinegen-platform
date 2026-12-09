import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback, getAeoLocaleCode } from "@/lib/seo";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "au",
  globalPath: "/manual",
  title: "PineGen AI Manual - How to Build Pine Script AI Strategies",
  description: "Step-by-step guides for using PineGen AI features. Learn how to generate Pine Script AI code, fix errors, and build TradingView strategies with ease.",
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/au/manual", fallbackMetadata);
}

export default function AUManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-manual-au"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "au",
          localeCode: getAeoLocaleCode("au"),
          pagePath: "manual",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
