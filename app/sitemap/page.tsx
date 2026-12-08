import { Metadata } from "next";
import SiteMapContent from "@/app/components/site-map/SiteMapContent";
import { discoverSiteMapRoutes } from "@/app/lib/sitemap/discoverAppRoutes";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { buildAbsoluteUrl } from "@/lib/seo";

const domain = getConfig().MAIN_DOMAIN;

const fallbackMetadata: Metadata = {
  title: "Site Map | PineGen AI",
  description:
    "Navigate all public pages on PineGen AI: product, resources by category, legal pages, billing, and language-specific URLs.",
  openGraph: {
    title: "Site Map | PineGen AI",
    description:
      "Navigate all public pages on PineGen AI: product, resources by category, legal pages, billing, and language-specific URLs.",
    url: buildAbsoluteUrl("/sitemap", { origin: domain }),
    type: "website",
  },
  alternates: {
    canonical: buildAbsoluteUrl("/sitemap", { origin: domain }),
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/sitemap", fallbackMetadata);
}

export default function SiteMapPage() {
  const routes = discoverSiteMapRoutes();
  return <SiteMapContent routes={routes} />;
}
