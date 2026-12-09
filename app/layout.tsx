import type { Metadata } from "next";
import { headers } from "next/headers";

import "./globals.css";
import "@/lib/setServerConfig";
import RootLayoutClient from "./components/RootLayoutClient";
import { Providers } from "./providers";
import Script from "next/script";
import UTMCapture from "./components/UTMCapture";
import { ErrorBoundary } from "./components/ErrorBoundary";
import TrackingScripts from "./components/TrackingScripts";
import InAppBrowserBanner from "./components/InAppBrowserBanner";
import getConfig from "./utils/config";
import { ogImagePath } from "./lib/ogImage";
import { buildLanguageAlternates, buildAbsoluteUrl } from "@/lib/seo";
import XDefaultAlternateLink from "./components/XDefaultAlternateLink";
import AeoJsonLd from "./components/seo/AeoJsonLd";
import { getSchemaPlatform, LanguageService } from "@/lib/schema";
import { isProductionMarketingHost } from "@/lib/cms/environment";

const MAIN_DOMAIN = getConfig().MAIN_DOMAIN;
const HOME_ABSOLUTE_URL = buildAbsoluteUrl("/", { origin: MAIN_DOMAIN });
const HOME_LANGUAGE_ALTERNATES = Object.fromEntries(
  Object.entries(buildLanguageAlternates("/", { origin: MAIN_DOMAIN })).filter(
    ([hrefLang]) => hrefLang !== "x-default",
  ),
);
const SITE_SCHEMA_GRAPH = getSchemaPlatform().buildSiteGraph();
const languageService = new LanguageService();

export const metadata: Metadata = {
  title: "Pine Script AI Generator for TradingView | PineGen AI",
  description:
    "Build, refine, and backtest TradingView strategies with Pine Script AI Code Generator by PineGen. Real-time validation, live preview chart, and faster iteration. No coding needed.",

  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
  openGraph: {
    title: "Pine Script AI Generator for TradingView | PineGen AI",
    description:
      "Build, refine, and backtest TradingView strategies with Pine Script AI Code Generator by PineGen. Real-time validation, live preview chart, and faster iteration. No coding needed.",
    url: HOME_ABSOLUTE_URL,
    siteName: "PineGen AI",
    images: [
      {
        url: ogImagePath,
        width: 1200,
        height: 630,
        alt: "PineGen AI - Generate Pine Script strategies with AI",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pine Script AI Generator for TradingView | PineGen AI",
    description:
      "Build, refine, and backtest TradingView strategies with Pine Script AI Code Generator by PineGen. Real-time validation, live preview chart, and faster iteration. No coding needed.",
    site: "@PineGenAI",
    creator: "@pinegenai",
    images: [ogImagePath],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: HOME_ABSOLUTE_URL,
    languages: HOME_LANGUAGE_ALTERNATES,
  },
  metadataBase: new URL(MAIN_DOMAIN),
  other: {
    "social:youtube":
      process.env.NEXT_PUBLIC_YOUTUBE_URL ||
      "https://www.youtube.com/@pinegenai",
    "social:instagram":
      process.env.NEXT_PUBLIC_INSTAGRAM_URL ||
      "https://www.instagram.com/pinegenai/",
    "social:telegram":
      process.env.NEXT_PUBLIC_TELEGRAM_URL || "https://t.me/PineGenAI",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  shrinkToFit: "no",
  viewportFit: "cover",
  themeColor: "#000000",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headersList = await headers();
  // x-pathname is set by the proxy; fall back to Next.js internal headers
  // so lang/dir are correct even when the proxy is not in the request path.
  const rawPathname =
    headersList.get("x-pathname") ||
    headersList.get("x-invoke-path") ||
    headersList.get("x-matched-path") ||
    headersList.get("next-url") ||
    "";
  const host =
    headersList.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    headersList.get("host")?.trim() ||
    "";
  const isProdHost = isProductionMarketingHost(host);
  const { lang: htmlLang, dir: htmlDir } =
    languageService.htmlAttributes(rawPathname);

  return (
    <html lang={htmlLang} dir={htmlDir} data-scroll-behavior="smooth">
      <head>
        {!isProdHost && (
          <meta name="robots" content="noindex, nofollow" />
        )}
        <link rel="manifest" href="/site.webmanifest" />

        {/* Favicon Configuration */}
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
        <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon" />
        <link rel="apple-touch-icon" href="/favicon.png" />

        <meta name="theme-color" content="#000000" />
        <meta name="msapplication-TileColor" content="#000000" />

        {/* Additional Social Media Meta Tags */}
        <meta property="fb:app_id" content="742361185236723" />
        <meta name="telegram:channel" content="@PineGenAI" />

        {/*
          Critical preloads - placed in the server-rendered <head> so they fire
          immediately with the first HTML byte, before any JS hydration.
          This is the single most impactful fix for mobile LCP.
        */}
        <link
          rel="preload"
          href="/logo-header.webp"
          as="image"
          type="image/webp"
          fetchPriority="high"
        />

        {/* DNS prefetch + preconnect for external resources */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="//www.googletagmanager.com" />
        <link rel="dns-prefetch" href="//www.clarity.ms" />
        <link rel="dns-prefetch" href="//connect.facebook.net" />
      </head>

      <body suppressHydrationWarning>
        {SITE_SCHEMA_GRAPH && (
          <AeoJsonLd id="organization-ldjson" data={SITE_SCHEMA_GRAPH} />
        )}
        <div id="app-root">
          <TrackingScripts />
          <InAppBrowserBanner />
          <ErrorBoundary>
            <Providers>
              <RootLayoutClient>
                <XDefaultAlternateLink href={HOME_ABSOLUTE_URL} />
                <UTMCapture />
                <Script src="/js/config.js" strategy="beforeInteractive" />
                {children}
              </RootLayoutClient>
            </Providers>
          </ErrorBoundary>
        </div>
      </body>
    </html>
  );
}
