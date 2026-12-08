const withNextIntl = require("next-intl/plugin")("./i18n.ts");
const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});
const { generateRedirects } = require("./config/redirects.js");
const child_process = require("child_process");

let appVersion = process.env.APP_VERSION || "dev";
if (appVersion === "dev" && process.env.NODE_ENV !== "development") {
  try {
    appVersion = child_process
      .execSync("git describe --tags --always", { stdio: "pipe" })
      .toString()
      .trim();
  } catch (e) {
    console.warn("Could not determine git tag, defaulting to 'dev'");
  }
}

const isVercelBuild = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_TARGET_ENV,
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  // Note: Turbopack is for development only (use --turbo flag with next dev)
  // Production builds use Webpack by default
  // Standalone output is for the Docker image and `npm start`. Vercel packages
  // Next.js itself and can fail on standalone, so skip it in Vercel builds
  // (Vercel sets these system env vars in its builds, including `vercel build`).
  output: isVercelBuild ? undefined : "standalone",
  // lib/serverConfigFromFile.ts and lib/serverPublicConfig.js read
  // public/js/config.js with fs at runtime. Vercel serves public/ from its CDN,
  // so server functions only get the file if it is traced into every route.
  outputFileTracingIncludes: {
    "/*": ["./public/js/config.js"],
  },
  productionBrowserSourceMaps: true,
  /** Enforce no trailing slash on page URLs (root `/` is the only exception). */
  trailingSlash: false,
  skipTrailingSlashRedirect: true,

  // Keep dev logging lightweight to reduce terminal I/O and disk churn.
  logging:
    process.env.NODE_ENV === "production"
      ? undefined
      : {
        fetches: {
          fullUrl: false,
          hmrRefreshes: false,
        },
      },

  images: {
    // Image optimization enabled for WebP/AVIF conversion - critical for mobile LCP
    dangerouslyAllowSVG: true,
    // `next dev` only. Next 16's /_next/image refuses any remote image whose
    // host resolves to a non-public address. On networks with DNS64/NAT64
    // (e.g. mobile hotspots), macOS can resolve cms.pinegen.ai to the NAT64
    // address 64:ff9b::82a2:ff0a, so every CMS image fails locally with
    // 400 '"url" parameter is not allowed' ("resolved to private ip").
    // Builds (`next build` / `next start`) and production keep the check on,
    // because remotePatterns below allow every host.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    formats: ["image/webp"],
    // Sizes tuned for mobile-first: cover common breakpoints
    deviceSizes: [390, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      // Allow all HTTPS domains
      {
        protocol: "https",
        hostname: "**",
      },
      // Allow all HTTP domains (for local/staging CMS)
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },

  typescript: {
    ignoreBuildErrors: false,
  },

  // ESLint configuration moved out of next.config.js in Next.js 16+
  // Configure ESLint via .eslintrc.json or use 'next lint' command

  // Performance optimizations
  // swcMinify: true, // Removed - SWC minification is enabled by default in Next.js 13+
  compress: true, // Enable gzip compression
  poweredByHeader: false, // Remove X-Powered-By header for security

  typedRoutes: false,

  // Security Headers
  async headers() {
    // Disable HSTS and CSP upgrade-insecure-requests in development; otherwise
    // the browser forces all HTTP asset requests (CSS, JS, images) on localhost to HTTPS,
    // causing CSS and images to fail loading.
    if (process.env.NODE_ENV !== "production") {
      return [];
    }

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(self), geolocation=(), interest-cohort=()",
          },
          {
            key: "Content-Security-Policy",
            value: "upgrade-insecure-requests; frame-ancestors 'self'",
          },
        ],
      },
    ];
  },

  // Dynamic redirects loaded from config/redirects.json
  // In development: Only use manual redirects (synchronous, no file writes)
  // In production: Auto-detect slug changes from Strapi and merge with manual redirects
  async redirects() {
    try {
      // In development, use synchronous redirects only to prevent restart loops
      // Also check NODE_ENV explicitly to ensure we're in dev mode
      const isDev =
        process.env.NODE_ENV === "development" || !process.env.NODE_ENV;
      if (isDev) {
        // Keep development redirects deterministic and non-mutating
        // while preserving the same canonical redirect logic.
        return await generateRedirects({ includeAutoDetected: false });
      }

      // In production builds, use full redirect generation with auto-detection
      return await generateRedirects();
    } catch (error) {
      process.stderr.write(
        `[Next Config] Error generating redirects, using empty fallback: ${error?.message ?? String(error)}\n`,
      );
      // Return empty array to prevent build failure
      return [];
    }
  },

  experimental: {
    serverActions: {
      enabled: true,
    },
    // Turbopack's on-disk cache causes heavy I/O on Windows (compaction + SST writes).
    // Opt out in dev; use `npm run dev:turbo` only when you explicitly want Turbopack.
    turbopackFileSystemCacheForDev: false,
    turbopackFileSystemCacheForBuild: false,
    // Reduce TBT: enable package-level tree-shaking for these libraries so only
    // used exports are bundled - cuts JS parse time on slow mobile CPUs.
    optimizePackageImports: [
      "framer-motion",
      "lucide-react",
      "react-icons",
      "@headlessui/react",
      "date-fns",
    ],
  },

  // Turbopack is only for development (use --turbo flag)
  // Removed turbopack config as it causes build issues in production
  // Turbopack configuration should not be in next.config.js for production builds

  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Avoid webpack persisting large cache files to disk during local dev.
      config.cache = { type: "memory" };

      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          "**/node_modules/**",
          "**/.next/**",
          "**/logs/**",
          "**/.git/**",
          "**/coverage/**",
          "**/dist/**",
          "**/.cursor/**",
        ],
      };
    }

    // The chunking below is for browser bundles only. Server bundles keep
    // Next's own chunking: in dev, Next 16 writes the proxy.ts entry to one
    // fixed file (middleware.js), so `maxSize` splitting it made two chunks
    // write that file and `npm run dev` failed with "Conflict: Multiple
    // chunks emit assets to the same filename middleware.js".
    if (isServer) {
      return config;
    }

    config.optimization = {
      ...config.optimization,
      minimize: !dev,
      splitChunks: {
        chunks: "all",
        minSize: 20000,
        maxSize: 244000,
        minChunks: 1,
        maxAsyncRequests: 30,
        maxInitialRequests: 30,
        cacheGroups: {
          // Isolate heavy editor libraries so they don't inflate the main vendor chunk.
          // These are only loaded on the /app editor route, not the landing page.
          editorLibs: {
            test: /[\\/]node_modules[\\/](@monaco-editor|@uiw|@codemirror|codemirror|lottie-web|gsap)[\\/]/,
            name: "editor-libs",
            chunks: "async",
            priority: 30,
            reuseExistingChunk: true,
          },
          defaultVendors: {
            test: /[\\/]node_modules[\\/]/,
            priority: -10,
            reuseExistingChunk: true,
          },
          default: {
            minChunks: 2,
            priority: -20,
            reuseExistingChunk: true,
          },
        },
      },
    };

    return config;
  },
};

module.exports = withBundleAnalyzer(withNextIntl(nextConfig));
