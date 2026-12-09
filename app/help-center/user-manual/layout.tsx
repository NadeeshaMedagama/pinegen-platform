import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { ogImagePath } from "@/app/lib/ogImage";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI Documentation & User Guide",
  description:
    "Explore PineGen AI documentation to learn how to write better prompts, use features effectively, and build validated TradingView strategies with Pine Script AI.",
  openGraph: {
    title: "PineGen AI Documentation & User Guide",
    description:
      "Explore PineGen AI documentation to learn how to write better prompts, use features effectively, and build validated TradingView strategies with Pine Script AI.",
    url: `${getConfig().MAIN_DOMAIN}/help-center/user-manual`,
    siteName: "PineGen AI",
    type: "website",
    images: [
      {
        url: ogImagePath,
        width: 1200,
        height: 630,
        alt: "PineGen AI - Generate Pine Script strategies with AI",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PineGen AI Documentation & User Guide",
    description:
      "Explore PineGen AI documentation to learn how to write better prompts, use features effectively, and build validated TradingView strategies with Pine Script AI.",
    images: [ogImagePath],
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/help-center/user-manual`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/help-center/user-manual", fallbackMetadata);
}

export default function UserManualLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
