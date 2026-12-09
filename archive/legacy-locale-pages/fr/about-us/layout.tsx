import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "À propos de PineGen AI | Histoire et vision de Pine Script AI",
  description:
    "Découvrez l'histoire de PineGen AI, les raisons pour lesquelles nous avons créé une plateforme d'IA Pine Script et notre mission de simplifier la génération de code Pine Script pour TradingView pour les traders du monde entier.",
  openGraph: {
    title: "À propos de PineGen AI | Histoire et vision de Pine Script AI",
    description:
      "Découvrez l'histoire de PineGen AI, les raisons pour lesquelles nous avons créé une plateforme d'IA Pine Script et notre mission de simplifier la génération de code Pine Script pour TradingView pour les traders du monde entier.",
    url: `${getConfig().MAIN_DOMAIN}/fr/about-us`,
    siteName: "PineGen AI",
    locale: "fr",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/fr/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/fr/about-us", fallbackMetadata);
}

export default function FrAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
