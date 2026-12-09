import type { Metadata } from "next";
import getConfig from "../utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Login | PineGen AI | Ultimate Pine Script AI Generator",
  description:
    "Log in to PineGen AI to continue generating TradingView Pine Script strategies with AI. Access your saved threads, iterations, and validated code outputs.",
  openGraph: {
    title: "Login | PineGen AI | Ultimate Pine Script AI Generator",
    description:
      "Log in to PineGen AI to continue generating TradingView Pine Script strategies with AI. Access your saved threads, iterations, and validated code outputs.",
    url: `${getConfig().MAIN_DOMAIN}/login`,
    siteName: "PineGen AI",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/login`,
  },
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/login", fallbackMetadata);
}

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
