import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "About PineGen AI | Our Story, Mission, Vision for Pine Script AI",
  description:
    "Discover the story behind PineGen AI, why we built a Pine Script AI platform, and our mission to simplify TradingView Pine Script Code generation for traders worldwide.",
  openGraph: {
    title: "About PineGen AI | Our Story, Mission, Vision for Pine Script AI",
    description:
      "Discover the story behind PineGen AI, why we built a Pine Script AI platform, and our mission to simplify TradingView Pine Script Code generation for traders worldwide.",
    url: `${getConfig().MAIN_DOMAIN}/us/about-us`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About PineGen AI | Our Story, Mission, Vision for Pine Script AI",
    description:
      "Discover the story behind PineGen AI, why we built a Pine Script AI platform, and our mission to simplify TradingView Pine Script Code generation for traders worldwide.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/about-us`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/about-us", fallbackMetadata);
}

export default function UsAboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
