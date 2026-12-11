/**
 * One-time export: pulls FAQ categories + items from Strapi into JSON.
 *
 * Usage:
 *   npm run cms:export-faq
 *
 * Requires STRAPI_URL in .env.local (or config).
 * Writes: data/faq-strapi-export.json
 */

import fs from "fs";
import path from "path";
import { config as loadEnv } from "dotenv";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });

function resolveStrapiUrl(): string {
  const fromEnv = process.env.STRAPI_URL?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(root, "public/js/config.js");
    const raw = fs.readFileSync(configPath, "utf8");
    const match = raw.match(/STRAPI_URL:\s*["']([^"']+)["']/);
    if (match?.[1]) return match[1].trim();
  } catch {
    /* ignore */
  }
  return "";
}

async function main(): Promise<void> {
  const { fetchFaqFromStrapi } = await import("../lib/faq/fetchFaqFromStrapi");
  const { faqDataToCmsPayload } = await import("../lib/cms/faq-cms-transform");

  const strapiUrl = resolveStrapiUrl();
  if (!strapiUrl) {
    console.error("\nSTRAPI_URL not set and public/js/config.js has no URL.\n");
    process.exit(1);
  }

  console.log(`Fetching from Strapi: ${strapiUrl}`);
  const data = await fetchFaqFromStrapi(strapiUrl);
  if (!data?.categories?.length) {
    console.error("\nNo FAQ data returned from Strapi. Check STRAPI_URL.\n");
    process.exit(1);
  }

  const itemCount = Object.values(data.faqsByCategory).flat().length;
  const payload = faqDataToCmsPayload(data, {
    metaTitle: "PineGen AI FAQ | Pine Script AI for TradingView",
    metaDescription:
      "Find answers about Pine Script AI for TradingView, including generation, real-time validation, pricing, subscriptions, and troubleshooting support.",
    h1: "FAQ",
    introText:
      "These are the most commonly asked questions about PineGen AI. Can't find what you are looking for? Chat to our friendly team!",
  });

  const outDir = path.resolve(root, "data");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "faq-strapi-export.json");
  const exportDoc = {
    exportedAt: new Date().toISOString(),
    source: "strapi",
    categoriesCount: data.categories.length,
    itemsCount: itemCount,
    payload,
  };

  fs.writeFileSync(outPath, JSON.stringify(exportDoc, null, 2), "utf8");
  console.log(`\nExported ${itemCount} FAQ items in ${data.categories.length} categories`);
  console.log(`→ ${outPath}\n`);
}

main().catch((e: unknown) => {
  console.error("\nExport failed:", e);
  process.exit(1);
});
