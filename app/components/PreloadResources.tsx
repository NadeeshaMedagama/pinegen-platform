"use client";

import Head from "next/head";

export default function PreloadResources() {
  return (
    <Head>
      {/* Keep only truly critical image preload to avoid early network contention */}
      <link
        rel="preload"
        href="/logo-header.webp"
        as="image"
        type="image/webp"
        fetchPriority="high"
      />

      {/* DNS prefetch for external resources - moved to end */}
      <link rel="dns-prefetch" href="//www.googletagmanager.com" />
      <link rel="dns-prefetch" href="//www.clarity.ms" />

      {/* System fonts - no external font loading needed */}
    </Head>
  );
}
