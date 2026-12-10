import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { ABOUT_PAGE_FALLBACK_SEO } from "@/lib/cms/support-route-seo-defaults";

const fallbackMetadata: Metadata = {
  title: ABOUT_PAGE_FALLBACK_SEO.title,
  description: ABOUT_PAGE_FALLBACK_SEO.description,
  openGraph: {
    title: ABOUT_PAGE_FALLBACK_SEO.title,
    description: ABOUT_PAGE_FALLBACK_SEO.description,
    url: `${getConfig().MAIN_DOMAIN}/about-us`,
    siteName: "PineGen AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: ABOUT_PAGE_FALLBACK_SEO.title,
    description: ABOUT_PAGE_FALLBACK_SEO.description,
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/about-us`,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/about-us", fallbackMetadata);
}

export default function AboutUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
