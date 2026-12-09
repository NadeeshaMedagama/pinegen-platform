import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "Pine Script KI-Generator für TradingView | PineGen AI";
const description =
  "Entwickeln, optimieren und testen Sie TradingView-Strategien mit dem Pine Script AI Code Generator von PineGen. Echtzeitvalidierung, Live-Chartvorschau und schnellere Iteration. Programmierkenntnisse sind nicht erforderlich.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/de`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de", fallbackMetadata);
}

export default function DeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-webpage-de"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "de",
              localeCode: "de",
              title,
              description,
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
