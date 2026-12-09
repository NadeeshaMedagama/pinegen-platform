import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI | Tarification du générateur d'IA Pine Script",
  description:
    "Découvrez les formules tarifaires de PineGen AI pour la génération de scripts Pine à l'aide de l'IA. Comparez les forfaits, les fonctionnalités et les abonnements pour la création et le test de code Pine Script.",
  openGraph: {
    title: "PineGen AI | Tarification du générateur d'IA Pine Script",
    description:
      "Découvrez les formules tarifaires de PineGen AI pour la génération de scripts Pine à l'aide de l'IA. Comparez les forfaits, les fonctionnalités et les abonnements pour la création et le test de code Pine Script.",
    url: `${getConfig().MAIN_DOMAIN}/fr/pricing`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr/pricing", fallbackMetadata);
}

export default function FrPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-fr"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "fr",
          localeCode: "fr",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
