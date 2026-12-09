import type { Metadata } from "next";
import "./globals.css";
import "@/lib/setServerConfig";

export const metadata: Metadata = {
  title: "PineGen CMS",
  robots: { index: false, follow: false },
};

export default function CmsRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
