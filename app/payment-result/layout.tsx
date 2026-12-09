import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Payment Status | PineGen AI",
  description:
    "Check your PineGen AI payment result and subscription status. If you need help, contact support and we'll guide you through the next steps.",
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/payment-result", fallbackMetadata);
}

export default function PaymentResultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
