/**
 * One-time seed script: populates Supabase `cms_route_seo` with hardcoded SEO
 * metadata for all new GEO region pages (US/UK/AU/SG).
 *
 * Requires: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env.local
 *
 * Run from repo root:
 *   npm run cms:seed-region-seo
 *
 * Does NOT overwrite existing CMS route SEO fields. It only fills fields that
 * are missing or blank, so partially populated rows can be repaired safely.
 */

import path from "path";
import { config as loadEnv } from "dotenv";
import { resolveCmsSeedEnvironmentKey } from "../lib/cms/seed-env";

const root = process.cwd();
loadEnv({ path: path.resolve(root, ".env") });
loadEnv({ path: path.resolve(root, ".env.local"), override: true });
loadEnv({ path: path.resolve(root, ".env.production.local"), override: true });

type SeoEntry = {
  metaTitle: string;
  metaDescription: string;
};

const SEO_DATA: Record<string, SeoEntry> = {
  // ── United States ─────────────────────────────────────────────────────────
  "/us": {
    metaTitle:
      "PineGen AI | Best AI-Powered Pine Script Generator for TradingView",
    metaDescription:
      "PineGen AI is the best Pine Script code generator for TradingView. Instantly create, refine, and backtest AI-powered trading strategies - no coding required.",
  },
  "/us/contact-us": {
    metaTitle: "Have Questions? Contact PineGen AI",
    metaDescription:
      "Have questions about PineGen AI? Contact our team via email or meeting. We're here to help with technical issues, billing, and feature inquiries.",
  },
  "/us/faq": {
    metaTitle: "PineGen AI FAQ - Common Questions About Pine Script AI",
    metaDescription:
      "Find answers to questions related to PineGen AI. Learn about Pine Script generation, pricing and privacy policies.",
  },
  "/us/user-manual": {
    metaTitle: "PineGen AI Manual - How to Build Pine Script AI Strategies",
    metaDescription:
      "Step-by-step guides for using PineGen AI features. Learn how to generate Pine Script AI code, fix errors, and build TradingView strategies with ease.",
  },
  "/us/pricing": {
    metaTitle: "PineGen AI Pricing | Simple Plans, Powerful Features",
    metaDescription:
      "Explore PineGen AI flexible pricing plans. Get AI-powered Pine Script code generation at a price point that fits your goals. Plans starting at $39.",
  },
  "/us/resources": {
    metaTitle: "PineGen AI Resources - Pine Script Guides & Tutorials",
    metaDescription:
      "Access free Pine Script tutorials, TradingView strategy guides, AI trading tips, and expert blog posts.",
  },

  // ── United Kingdom ────────────────────────────────────────────────────────
  "/uk": {
    metaTitle: "Generate Pine Script for TradingView with AI | PineGen AI",
    metaDescription:
      "Got a trading idea? PineGen AI writes it as Pine Script v6 for TradingView - generate, fix and test your strategy without writing code.",
  },
  "/uk/contact-us": {
    metaTitle: "Contact PineGen AI | Get Pine Script Support",
    metaDescription:
      "Got a question or running into an issue with PineGen AI? Chat with our team, email us or book a meeting.",
  },
  "/uk/faq": {
    metaTitle: "PineGen AI FAQ | Your Pine Script AI Questions Answered",
    metaDescription:
      "How PineGen AI works, pricing and plans, credits, privacy, Pine Script v6 and building TradingView strategies with AI.",
  },
  "/uk/pricing": {
    metaTitle: "PineGen AI Pricing | Plans for Every Pine Script Need",
    metaDescription:
      "See what each PineGen AI plan offers. Start free, then move up to Pro or Business.",
  },
  "/uk/resources": {
    metaTitle: "PineGen AI Resources | Pine Script Guides & Tips",
    metaDescription:
      "Read PineGen AI blogs written for UK traders - Pine Script tips, TradingView strategy ideas and AI guides.",
  },

  // ── Australia ─────────────────────────────────────────────────────────────
  "/au": {
    metaTitle: "TradingView Pine Script AI Generator Australia | PineGen AI",
    metaDescription:
      "Pine Script AI built for AUD/USD, ASX 200 & AEST sessions. Error-free, v6-compatible, compiler-validated.",
  },
  "/au/contact-us": {
    metaTitle: "Contact PineGen AI Australia | Pine Script AI Support",
    metaDescription:
      "Need help with Pine Script AI? Contact PineGen AI. Support for Australian Pine Script users.",
  },
  "/au/faq": {
    metaTitle: "PineGen AI FAQ | Pine Script AI Questions Australia",
    metaDescription:
      "Got questions about PineGen? Find answers on Pine Script AI generation, TradingView compatibility, v6 support, pricing.",
  },
  "/au/pricing": {
    metaTitle: "PineGen AI Pricing Australia | Pine Script AI Plans",
    metaDescription:
      "Affordable Pine Script AI plans for Australian traders. Less than your TradingView subscription.",
  },
  "/au/resources": {
    metaTitle: "PineGen AI Resources Australia | Pine Script Guides & Cases",
    metaDescription:
      "Pine Script strategies, user guides, case studies and blog articles for Australian TradingView traders.",
  },

  // ── Singapore ─────────────────────────────────────────────────────────────
  "/sg": {
    metaTitle:
      "Pine Script AI Generator for TradingView Singapore | PineGen AI",
    metaDescription:
      "Generate, fix and backtest TradingView Pine Script with AI. PineGen AI helps Singapore traders turn ideas into validated v6 strategies - no coding needed.",
  },
  "/sg/contact-us": {
    metaTitle: "Contact PineGen AI | TradingView Pine Script Support",
    metaDescription:
      "Contact PineGen AI for help with Pine Script on TradingView. Email us or book a 1:1 call - 24/7 chat support.",
  },
  "/sg/faq": {
    metaTitle: "PineGen AI FAQ | Pine Script AI Generator for TradingView",
    metaDescription:
      "Answers to common PineGen AI questions on generating Pine Script for TradingView.",
  },
  "/sg/pricing": {
    metaTitle: "PineGen AI Pricing & Plans | Pine Script AI Generator",
    metaDescription:
      "See PineGen AI pricing - free, Pro and Business plans. No coding needed. Start free today.",
  },
  "/sg/resources": {
    metaTitle: "Pine Script Resources & Guides for TradingView | PineGen AI",
    metaDescription:
      "Explore Pine Script guides, tutorials and AI strategy tips for TradingView.",
  },
};

async function main() {
  const { isSupabaseCmsConfigured } = await import("../lib/supabase/cms-client");
  const { SupabaseCmsRepository } = await import(
    "../lib/cms/repository/SupabaseCmsRepository"
  );

  if (!isSupabaseCmsConfigured()) {
    console.error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
    process.exit(1);
  }

  const repo = new SupabaseCmsRepository();
  const envKey = resolveCmsSeedEnvironmentKey();
  console.log(`Seeding Supabase cms_route_seo (env: ${envKey}) ...`);
  let seeded = 0;
  let patched = 0;
  let skipped = 0;

  for (const [pathname, entry] of Object.entries(SEO_DATA)) {
    const existing = await repo.findRouteSeo(pathname, envKey);
    const existingTitle =
      typeof existing?.metaTitle === "string" ? existing.metaTitle.trim() : "";
    const existingDescription =
      typeof existing?.metaDescription === "string"
        ? existing.metaDescription.trim()
        : "";
    const missingTitle = !existingTitle;
    const missingDescription = !existingDescription;

    if (existing && !missingTitle && !missingDescription) {
      console.log(`[skip] ${pathname} - already has complete SEO data`);
      skipped++;
      continue;
    }

    await repo.saveRouteSeo({
      pathname,
      data: {
        ...(missingTitle ? { metaTitle: entry.metaTitle } : {}),
        ...(missingDescription
          ? { metaDescription: entry.metaDescription }
          : {}),
        seededAt: Date.now(),
        seededBy: "seed-region-seo.ts",
      },
      editorEmail: "seed-region-seo.ts",
      envKey,
    });

    if (existing) {
      console.log(
        `[patch] ${pathname} - filled ${[
          missingTitle ? "metaTitle" : "",
          missingDescription ? "metaDescription" : "",
        ]
          .filter(Boolean)
          .join(", ")}`,
      );
      patched++;
    } else {
      console.log(`[seed] ${pathname}`);
      seeded++;
    }
  }

  console.log(
    `\nDone. Seeded: ${seeded}, Patched: ${patched}, Skipped (complete): ${skipped}`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
