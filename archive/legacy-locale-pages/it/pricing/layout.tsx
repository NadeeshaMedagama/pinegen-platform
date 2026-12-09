import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI | Piani tariffari del generatore di IA Pine Script",
  description:
    "Esplora i piani tariffari di PineGen AI per la generazione di IA Pine Script. Confronta piani, funzionalità e abbonamenti per la creazione e il test del codice Pine Script.",
  openGraph: {
    title: "PineGen AI | Piani tariffari del generatore di IA Pine Script",
    description:
      "Esplora i piani tariffari di PineGen AI per la generazione di IA Pine Script. Confronta piani, funzionalità e abbonamenti per la creazione e il test del codice Pine Script.",
    url: `${getConfig().MAIN_DOMAIN}/it/pricing`,
    siteName: "PineGen AI",
    locale: "it",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/it/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/it/pricing", fallbackMetadata);
}

export default function ItPricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-it"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "it",
          localeCode: "it",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
