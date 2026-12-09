import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Über PineGen AI | Unsere Geschichte und Vision für PineScript AI",
  description:
    "Entdecken Sie die Geschichte hinter PineGen AI, warum wir eine Pine Script AI-Plattform entwickelt haben und unsere Mission, die Generierung von TradingView Pine Script-Code für Händler weltweit zu vereinfachen.",
  openGraph: {
    title: "Über PineGen AI | Unsere Geschichte und Vision für PineScript AI",
    description:
      "Entdecken Sie die Geschichte hinter PineGen AI, warum wir eine Pine Script AI-Plattform entwickelt haben und unsere Mission, die Generierung von TradingView Pine Script-Code für Händler weltweit zu vereinfachen.",
    url: `${getConfig().MAIN_DOMAIN}/de/about-us`,
    siteName: "PineGen AI",
    locale: "de",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/de/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/de/about-us", fallbackMetadata);
}

export default function DeAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
