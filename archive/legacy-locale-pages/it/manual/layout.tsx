import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Documentazione e guida utente di PineGen AI",
  description:
    "Esplora la documentazione di PineGen AI per imparare a scrivere prompt migliori, utilizzare le funzionalità in modo efficace e creare strategie TradingView convalidate con Pine Script AI.",
  openGraph: {
    title: "Documentazione e guida utente di PineGen AI",
    description:
      "Esplora la documentazione di PineGen AI per imparare a scrivere prompt migliori, utilizzare le funzionalità in modo efficace e creare strategie TradingView convalidate con Pine Script AI.",
    url: `${getConfig().MAIN_DOMAIN}/it/manual`,
    siteName: "PineGen AI",
    locale: "it",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/it/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/it/manual", fallbackMetadata);
}

export default function ItManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-it"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "it",
              localeCode: "it",
              pagePath: "manual",
              title: "Documentazione e guida utente di PineGen AI",
              description:
                "Esplora la documentazione di PineGen AI per imparare a scrivere prompt migliori, utilizzare le funzionalità in modo efficace e creare strategie TradingView convalidate con Pine Script AI.",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
