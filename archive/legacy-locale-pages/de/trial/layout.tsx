import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "TradingView-Strategien generieren | Pine Script KI-Generator",
  description:
    "Nutzen Sie PineGen AI, um TradingView-Strategien mit Pine Script AI zu generieren. Sie erhalten validierten, fehlerfreien Code, können ihn per Chat verfeinern, in Charts in der Vorschau ansehen und eine Backtest-Zusammenfassung erhalten.",
  openGraph: {
    title: "TradingView-Strategien generieren | Pine Script KI-Generator",
    description:
      "Nutzen Sie PineGen AI, um TradingView-Strategien mit Pine Script AI zu generieren. Sie erhalten validierten, fehlerfreien Code, können ihn per Chat verfeinern, in Charts in der Vorschau ansehen und eine Backtest-Zusammenfassung erhalten.",
    url: `${getConfig().MAIN_DOMAIN}/de/trial`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de/trial", fallbackMetadata);
}

export default function DeTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-de"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "de",
          localeCode: "de",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
