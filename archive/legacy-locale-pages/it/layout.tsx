import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "Generatore di IA Pine Script per TradingView | PineGen AI";
const description =
  "Crea, perfeziona e sottoponi a backtest le strategie di TradingView con Pine Script AI Code Generator di PineGen. Convalida in tempo reale, grafico di anteprima in tempo reale e iterazione più rapida. Non è necessaria alcuna codifica.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/it`,
    siteName: "PineGen AI",
    locale: "it",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/it`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/it", fallbackMetadata);
}

export default function ItLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-webpage-it"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "it",
              localeCode: "it",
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
