import type { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI | Preispläne für den Pine Script AI Generator",
  description:
    "Entdecken Sie die Preispläne von PineGen AI für die KI-Generierung mit PineScript. Vergleichen Sie Pläne, Funktionen und Abonnements für die Entwicklung und das Testen von PineScript-Code.",
  openGraph: {
    title: "PineGen AI | Preispläne für den Pine Script AI Generator",
    description:
      "Entdecken Sie die Preispläne von PineGen AI für die KI-Generierung mit PineScript. Vergleichen Sie Pläne, Funktionen und Abonnements für die Entwicklung und das Testen von PineScript-Code.",
    url: `${getConfig().MAIN_DOMAIN}/de/pricing`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de/pricing`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de/pricing", fallbackMetadata);
}

export default function DePricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-pricing-de"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "de",
          localeCode: "de",
          pagePath: "pricing",
          title: fallbackMetadata.title as string,
          description: fallbackMetadata.description as string,
        })}
      />
      {children}
    </>
  );
}
