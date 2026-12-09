import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Informazioni su PineGen AI | Storia e visione di Pine Script AI",
  description:
    "Scopri la storia dietro PineGen AI, perché abbiamo creato una piattaforma Pine Script AI e la nostra missione: semplificare la generazione del codice Pine Script di TradingView per i trader di tutto il mondo.",
  openGraph: {
    title: "Informazioni su PineGen AI | Storia e visione di Pine Script AI",
    description:
      "Scopri la storia dietro PineGen AI, perché abbiamo creato una piattaforma Pine Script AI e la nostra missione: semplificare la generazione del codice Pine Script di TradingView per i trader di tutto il mondo.",
    url: `${getConfig().MAIN_DOMAIN}/it/about-us`,
    siteName: "PineGen AI",
    locale: "it",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/it/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/it/about-us", fallbackMetadata);
}

export default function ItAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
