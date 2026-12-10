import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Unsubscribe | Manage PineGen AI Email Preferences",
  description:
    "Update your email preferences or unsubscribe from PineGen AI communications. You can still receive important account and billing-related emails when required.",
  openGraph: {
    title: "Unsubscribe | Manage PineGen AI Email Preferences",
    description:
      "Update your email preferences or unsubscribe from PineGen AI communications. You can still receive important account and billing-related emails when required.",
    url: `${getConfig().MAIN_DOMAIN}/email-unsubscribe`,
    siteName: "PineGen AI",
    type: "website",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/email-unsubscribe`,
  },
  robots: {
    index: false,
    follow: false,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/email-unsubscribe", fallbackMetadata);
}

export default function EmailUnsubscribeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
