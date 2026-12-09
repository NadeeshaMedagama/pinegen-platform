import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Genera strategie per TradingView con Pine Script AI Generator",
  description:
    "Utilizza PineGen AI per generare strategie TradingView con Pine Script AI. Ottieni codice convalidato e privo di errori, perfezionalo tramite chat, visualizza l'anteprima sui grafici e ottieni un riepilogo del backtest.",
  openGraph: {
    title: "Genera strategie per TradingView con Pine Script AI Generator",
    description:
      "Utilizza PineGen AI per generare strategie TradingView con Pine Script AI. Ottieni codice convalidato e privo di errori, perfezionalo tramite chat, visualizza l'anteprima sui grafici e ottieni un riepilogo del backtest.",
    url: `${getConfig().MAIN_DOMAIN}/it/trial`,
    siteName: "PineGen AI",
    locale: "it",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/it/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/it/trial", fallbackMetadata);
}

export default function ItTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-it"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "it",
          localeCode: "it",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
