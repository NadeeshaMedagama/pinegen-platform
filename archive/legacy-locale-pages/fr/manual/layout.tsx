import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Documentation et guide de l'utilisateur de PineGen AI",
  description:
    "Explorez la documentation de PineGen AI pour apprendre à rédiger de meilleures invites, à utiliser efficacement les fonctionnalités et à créer des stratégies TradingView validées avec Pine Script AI.",
  openGraph: {
    title: "Documentation et guide de l'utilisateur de PineGen AI",
    description:
      "Explorez la documentation de PineGen AI pour apprendre à rédiger de meilleures invites, à utiliser efficacement les fonctionnalités et à créer des stratégies TradingView validées avec Pine Script AI.",
    url: `${getConfig().MAIN_DOMAIN}/fr/manual`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr/manual", fallbackMetadata);
}

export default function FrManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-fr"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "fr",
              localeCode: "fr",
              pagePath: "manual",
              title: "Documentation et guide de l'utilisateur de PineGen AI",
              description:
                "Explorez la documentation de PineGen AI pour apprendre à rédiger de meilleures invites, à utiliser efficacement les fonctionnalités et à créer des stratégies TradingView validées avec Pine Script AI.",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
