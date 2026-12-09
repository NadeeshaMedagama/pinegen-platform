import type { Metadata } from "next";
import getConfig from "../utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "PineGen AI Status | Live Uptime, Incidents & System Performance",
  description:
    "View real-time PineGen AI system status, uptime, and incident updates. Stay informed about platform availability, performance, and ongoing maintenance notices.",
  openGraph: {
    title: "PineGen AI Status | Live Uptime, Incidents & System Performance",
    description:
      "View real-time PineGen AI system status, uptime, and incident updates. Stay informed about platform availability, performance, and ongoing maintenance notices.",
    url: `${getConfig().MAIN_DOMAIN}/status`,
    siteName: "PineGen AI",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/status`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/status", fallbackMetadata);
}

export default function StatusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
