import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Générer des stratégies TradingView | Générateur d'IA Pine Script",
  description:
    "Utilisez PineGen AI pour générer des stratégies TradingView avec Pine Script AI. Obtenez un code validé et sans erreur, affinez-le par chat, prévisualisez-le sur des graphiques et consultez le résumé des backtests.",
  openGraph: {
    title: "Générer des stratégies TradingView | Générateur d'IA Pine Script",
    description:
      "Utilisez PineGen AI pour générer des stratégies TradingView avec Pine Script AI. Obtenez un code validé et sans erreur, affinez-le par chat, prévisualisez-le sur des graphiques et consultez le résumé des backtests.",
    url: `${getConfig().MAIN_DOMAIN}/fr/trial`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr/trial`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr/trial", fallbackMetadata);
}

export default function FrTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-fr"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "fr",
          localeCode: "fr",
          pagePath: "trial",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
