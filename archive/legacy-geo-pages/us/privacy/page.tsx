import { Metadata } from "next";
import { PrivacyPolicyContent } from "@/app/components/policy/PrivacyPolicyContent";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title:
    "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
  description:
    "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
  keywords: ["PineGen AI privacy policy", "privacy PineGen AI"],
  openGraph: {
    title:
      "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
    description:
      "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
    url: `${getConfig().MAIN_DOMAIN}/us/privacy`,
    type: "website",
  },
  twitter: {
    card: "summary",
    title:
      "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
    description:
      "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
  },
  alternates: {
    canonical: `${getConfig().MAIN_DOMAIN}/privacy`,
  },
  robots: {
    index: false,
    follow: true,
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/us/privacy", fallbackMetadata);
}

export default function PrivacyPage() {
  return <PrivacyPolicyContent />;
}


