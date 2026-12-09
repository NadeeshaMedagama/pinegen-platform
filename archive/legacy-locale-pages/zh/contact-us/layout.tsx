import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import {
  contactUsRootFallbackMetadata,
  default as ContactUsRootLayout,
} from "@/app/contact-us/layout";

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata(
    "/zh/contact-us",
    contactUsRootFallbackMetadata,
  );
}

export default ContactUsRootLayout;
