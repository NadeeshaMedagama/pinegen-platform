import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "關於 PineGen AI | 我們的故事、使命和願景，以及 PineScript AI",
  description:
    "了解 PineGen AI 背後的故事，了解我們為什麼建立 Pine Script AI 平台，以及我們簡化全球交易者 TradingView Pine Script 程式碼生成的使命。",
  openGraph: {
    title: "關於 PineGen AI | 我們的故事、使命和願景，以及 PineScript AI",
    description:
      "了解 PineGen AI 背後的故事，了解我們為什麼建立 Pine Script AI 平台，以及我們簡化全球交易者 TradingView Pine Script 程式碼生成的使命。",
    url: `${getConfig().MAIN_DOMAIN}/zh/about-us`,
    siteName: "PineGen AI",
    locale: "zh",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/zh/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/zh/about-us", fallbackMetadata);
}

export default function ZhAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
