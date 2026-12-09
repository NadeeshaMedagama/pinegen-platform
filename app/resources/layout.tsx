import React from "react";
import "./styles.css";
import { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { RESOURCES_HUB_FALLBACK_SEO } from "@/app/lib/resourceCollection";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: RESOURCES_HUB_FALLBACK_SEO.title,
  description: RESOURCES_HUB_FALLBACK_SEO.description,
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/resources`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    title: RESOURCES_HUB_FALLBACK_SEO.title,
    description: RESOURCES_HUB_FALLBACK_SEO.description,
    url: `${getConfig().MAIN_DOMAIN}/resources`,
  },
  twitter: {
    card: "summary_large_image",
    title: RESOURCES_HUB_FALLBACK_SEO.title,
    description: RESOURCES_HUB_FALLBACK_SEO.description,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/resources", fallbackMetadata);
}

export default function ResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
