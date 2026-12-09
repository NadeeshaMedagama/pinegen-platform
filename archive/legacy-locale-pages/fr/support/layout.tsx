import type { Metadata } from "next";
import Script from "next/script";
import getConfig from "@/app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const title = "Assistance PineGen IA | Obtenez de l'aide rapidement";
const description =
  "Obtenez de l'aide avec PineGen AI. Posez vos questions, résolvez les problèmes courants et bénéficiez d'une assistance personnalisée.";

const fallbackMetadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: `${getConfig().MAIN_DOMAIN}/fr/support`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr/support`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr/support", fallbackMetadata);
}

export default function FrSupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-support-fr"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "fr",
              localeCode: "fr",
              pagePath: "support",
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
