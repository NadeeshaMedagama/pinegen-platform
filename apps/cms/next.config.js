const path = require("path");
const dotenv = require("dotenv");

// Reuse the monorepo root env file (CMS secrets live there in local dev).
const repoRoot = path.join(__dirname, "../..");
dotenv.config({ path: path.join(repoRoot, ".env.local") });
dotenv.config({ path: path.join(repoRoot, ".env") });

const isBuild =
  process.argv.includes("build") || process.env.npm_lifecycle_event === "build";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Standalone Docker builds need the monorepo root for file tracing.
  // Never set this during `next dev` - Turbopack/webpack would load the
  // marketing app's root instrumentation.ts instead of apps/cms.
  ...(isBuild ? { outputFileTracingRoot: repoRoot } : {}),
  // Pin Turbopack project root to this app (not the monorepo root).
  turbopack: {
    root: __dirname,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  compress: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      enabled: true,
    },
  },
};

module.exports = nextConfig;
