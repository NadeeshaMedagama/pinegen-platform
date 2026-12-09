import type { Metadata } from "next";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";

const fallbackMetadata: Metadata = {
  title: "Checkout | PineGen AI",
  description: "Complete your subscription securely with Paddle.",
  robots: { index: false, follow: false },
};

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/paddle-checkout", fallbackMetadata);
}

export default function PaddleCheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
