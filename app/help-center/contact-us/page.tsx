import GeoContactPage from "@/app/components/contact-us/GeoContactPage";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { Metadata } from "next";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const origin = getConfig().MAIN_DOMAIN.replace(/\/+$/, "");
  const url = `${origin}/help-center/contact-us`;
  const title = "Contact Us | PineGen AI Support";
  const description = "Get in touch with the PineGen AI team for support, inquiries, or feedback.";

  const fallback = withDefaultSocialImages(
    {
      title,
      description,
      openGraph: {
        title,
        description,
        url,
        siteName: "PineGen AI",
        type: "website",
      },
      alternates: {
        canonical: url,
      },
    },
    { origin, alt: title },
  );

  return mergeRouteSeoOntoMetadata("/help-center/contact-us", fallback);
}

export default function ContactUsPage() {
  return <GeoContactPage cmsLocale="en" />;
}
