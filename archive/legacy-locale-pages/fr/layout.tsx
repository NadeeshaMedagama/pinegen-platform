import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "Générateur d'IA Pine Script pour TradingView | PineGen AI";
const description =
  "Créez, optimisez et testez vos stratégies TradingView grâce au générateur de code IA Pine Script de PineGen. Validation en temps réel, aperçus graphiques en direct et itérations plus rapides. Aucune programmation requise.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/fr`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr", fallbackMetadata);
}

export default function FrLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-webpage-fr"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "fr",
              localeCode: "fr",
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
