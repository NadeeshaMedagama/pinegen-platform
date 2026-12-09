import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Payment Successful | PineGen AI Subscription Activated",
  description:
    "Your payment was successful and your PineGen AI subscription is active. Start generating TradingView Pine Script code with AI, real-time validation, and fast iteration.",
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/payment/success", fallbackMetadata);
}

export default function PaymentSuccessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
