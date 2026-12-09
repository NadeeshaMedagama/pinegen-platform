import type { Metadata } from "next";
import { ogImagePath } from "@/app/lib/ogImage";
import getConfig from "app/utils/config";
import { buildLocaleContentPageAeoGraph } from "@/app/lib/schema/aeo";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Generate TradingView Strategies | Pine Script AI Generator",
  description:
    "Use PineGen AI to generate TradingView strategies with Pine Script AI. Get validated, error-free code, refine with chat, preview on charts, and get backtest summary.",
  keywords: [
    "pine script ai",
    "pine script generator",
    "free trial",
    "tradingview",
    "AI trading",
    "strategy generator",
    "pine script code generator",
  ],
  openGraph: {
    title: "Generate TradingView Strategies | Pine Script AI Generator",
    description:
      "Use PineGen AI to generate TradingView strategies with Pine Script AI. Get validated, error-free code, refine with chat, preview on charts, and get backtest summary.",
    url: `${getConfig().MAIN_DOMAIN}/us/trial`,
    siteName: "PineGen AI",
    images: [
      {
        url: ogImagePath,
        width: 1200,
        height: 630,
        alt: "PineGen AI - Generate Pine Script strategies with AI",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Generate TradingView Strategies | Pine Script AI Generator",
    description:
      "Use PineGen AI to generate TradingView strategies with Pine Script AI. Get validated, error-free code, refine with chat, preview on charts, and get backtest summary.",
    site: "@pinescriptsai",
    creator: "@pinescriptsai",
    images: [ogImagePath],
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/trial`,
    languages: {
      "x-default": `${getConfig().MAIN_DOMAIN}/trial`,
      ar: `${getConfig().MAIN_DOMAIN}/ar/trial`,
      de: `${getConfig().MAIN_DOMAIN}/de/trial`,
      fr: `${getConfig().MAIN_DOMAIN}/fr/trial`,
      hi: `${getConfig().MAIN_DOMAIN}/hi/trial`,
      it: `${getConfig().MAIN_DOMAIN}/it/trial`,
      zh: `${getConfig().MAIN_DOMAIN}/zh/trial`,
    },
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/trial", fallbackMetadata);
}

export default function UsTrialLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AeoJsonLd
        id="aeo-trial-us"
        data={buildLocaleContentPageAeoGraph({
          baseUrl: getConfig().MAIN_DOMAIN,
          localePath: "us",
          localeCode: "en-US",
          pagePath: "trial",
          title: "Generate TradingView Strategies | Pine Script AI Generator",
          description:
            "Use PineGen AI to generate TradingView strategies with Pine Script AI. Get validated, error-free code, refine with chat, preview on charts, and get backtest summary.",
        })}
      />
      {children}
    </>
  );
}
