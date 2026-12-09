import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import Script from "next/script";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI Dokumentation und Benutzerhandbuch",
  description:
    "Die PineGen AI-Dokumentation erklärt, wie man bessere Eingabeaufforderungen schreibt, Funktionen effektiv nutzt und validierte TradingView-Strategien mit Pine Script AI erstellt.",
  openGraph: {
    title: "PineGen AI Dokumentation und Benutzerhandbuch",
    description:
      "Die PineGen AI-Dokumentation erklärt, wie man bessere Eingabeaufforderungen schreibt, Funktionen effektiv nutzt und validierte TradingView-Strategien mit Pine Script AI erstellt.",
    url: `${getConfig().MAIN_DOMAIN}/de/manual`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de/manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de/manual", fallbackMetadata);
}

export default function DeManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Script
        id="aeo-manual-de"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLocaleContentPageAeoGraph({
              baseUrl: getConfig().MAIN_DOMAIN,
              localePath: "de",
              localeCode: "de",
              pagePath: "manual",
              title: "PineGen AI Dokumentation und Benutzerhandbuch",
              description:
                "Die PineGen AI-Dokumentation erklärt, wie man bessere Eingabeaufforderungen schreibt, Funktionen effektiv nutzt und validierte TradingView-Strategien mit Pine Script AI erstellt.",
            }),
          ),
        }}
      />
      {children}
    </>
  );
}
