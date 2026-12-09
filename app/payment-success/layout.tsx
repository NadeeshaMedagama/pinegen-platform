import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Payment Successful | PineGen AI",
  description: "Your payment was successful. Redirecting to the app.",
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/payment-success", fallbackMetadata);
}

export default function PaymentSuccessLegacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
