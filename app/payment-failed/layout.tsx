import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Payment Failed | PineGen AI",
  description:
    "Your payment couldn't be completed. Try again or use another method to activate your PineGen AI subscription and continue generating TradingView Pine Script Code.",
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/payment-failed", fallbackMetadata);
}

export default function PaymentFailedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
