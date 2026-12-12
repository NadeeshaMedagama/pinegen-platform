/** @jest-environment node */
/**
 * Spec and boundary coverage checks for Phase 4 (spec: A10 Coverage Tests 1–3 · A12 · A13):
 * 1. `routeTemplates.ts` covers every `app/**\/page.tsx` route file (134 total: 100 schema + 34 none).
 * 2. Every type and property printed across all templates belongs to an allowed `ATTRIBUTE_TREE` row,
 *    and no `drop`, `skip`, or banned type/property ever appears.
 * 3. No `"use client"` file imports `@/lib/schema` or `lib/currency/rates.server`.
 */
import fs from "node:fs";
import path from "node:path";
import type { PricingCurrencyContext } from "@/app/components/pricing/pricingCurrencyContext";
import { getSchemaPlatform, type JsonLd, type JsonLdDocument, type PageSchemaInput } from "@/lib/schema";
import { bannedPropertiesFor, BANNED_TYPES } from "@/lib/schema/config/banned";
import { ATTRIBUTE_TREE } from "@/lib/schema/spec/attributeTree";
import {
  NO_SCHEMA_ROUTE_COUNT,
  ROUTE_TEMPLATE_ASSIGNMENTS,
  SCHEMA_ROUTE_COUNT,
  TOTAL_ROUTE_COUNT,
} from "@/lib/schema/spec/routeTemplates";
import {
  DEFAULT_FAKE_LIVE_PRICING,
  createFakeServices,
} from "@/lib/schema/testing/createFakeServices";

const REPO_ROOT = path.resolve(__dirname, "../../../..");

function walkFiles(dir: string, predicate: (filePath: string) => boolean): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      results.push(...walkFiles(full, predicate));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

const NODE_TYPE_TO_SPEC_NAMES: Readonly<Record<string, readonly string[]>> = {
  Organization: ["Organization"],
  WebSite: ["WebSite"],
  SoftwareApplication: ["SoftwareApplication"],
  AggregateOffer: ["AggregateOffer"],
  Offer: ["Offer"],
  UnitPriceSpecification: ["Offer"],
  WebPage: ["WebPage (or its subtype)"],
  AboutPage: ["WebPage (or its subtype)"],
  ContactPage: ["WebPage (or its subtype)"],
  CollectionPage: ["WebPage (or its subtype)"],
  ProfilePage: ["WebPage (or its subtype)"],
  BreadcrumbList: ["BreadcrumbList"],
  ListItem: ["ListItem"],
  FAQPage: ["FAQPage", "WebPage (or its subtype)"],
  Question: ["Question"],
  Answer: ["Answer"],
  BlogPosting: ["Article"],
  Article: ["Article"],
  TechArticle: ["TechArticle"],
  Person: ["Person"],
  ItemList: ["ItemList"],
};

const INLINE_CHILD_ALLOWED_PROPS: Readonly<Record<string, readonly string[]>> = {
  ImageObject: ["url", "width", "height"],
  ContactPoint: ["contactType", "email", "availableLanguage", "url"],
  // Inline Organization.parentOrganization or D8 AuthorOrganization
  Organization: ["name", "@id", "url", "sameAs"],
  UnitPriceSpecification: ["price", "priceCurrency", "billingDuration", "unitCode"],
  Person: ["@id", "name", "url"],
};

function allowedPropertiesForSpecNodes(specNodeNames: readonly string[]): Set<string> {
  const allowed = new Set<string>(["@type"]);
  for (const row of ATTRIBUTE_TREE.rows) {
    if (!specNodeNames.includes(row.node)) continue;
    const isAllowed =
      row.status === "keep" ||
      row.status === "fix" ||
      row.status === "new" ||
      row.resolution?.effect === "print-when-owned";
    if (isAllowed && row.kind === "property") {
      allowed.add(row.property);
    }
  }
  return allowed;
}

function collectTypedObjects(value: unknown, out: Array<{ obj: JsonLd; inline: boolean }>, isRootNode: boolean): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectTypedObjects(item, out, false);
    }
    return;
  }
  if (typeof value !== "object" || value === null) return;
  const record = value as JsonLd;
  if (typeof record["@type"] === "string") {
    out.push({ obj: record, inline: !isRootNode });
  }
  for (const [key, child] of Object.entries(record)) {
    if (key === "@context") continue;
    collectTypedObjects(child, out, false);
  }
}

const LIVE_USD_CTX: PricingCurrencyContext = {
  currency: "USD",
  currencySymbol: "$",
  exchangeRate: 1,
  disclaimer: "",
  rateSource: "live",
};

describe("A10 Coverage Tests: route map, attribute tree, and client boundary", () => {
  it("Coverage Test 1: routeTemplates.ts maps all 134 app/**/page.tsx files and every route's renderer declares its exact template", () => {
    const actualRouteFiles = walkFiles(path.join(REPO_ROOT, "app"), (file) =>
      file.endsWith(`${path.sep}page.tsx`),
    )
      .map((absPath) => path.relative(REPO_ROOT, absPath).split(path.sep).join("/"))
      .sort();

    const mappedRouteFiles = ROUTE_TEMPLATE_ASSIGNMENTS.map((entry) => entry.routeFile).sort();

    expect(actualRouteFiles).toHaveLength(TOTAL_ROUTE_COUNT);
    expect(mappedRouteFiles).toEqual(actualRouteFiles);

    const schemaCount = ROUTE_TEMPLATE_ASSIGNMENTS.filter((e) => e.template !== "none").length;
    const noneCount = ROUTE_TEMPLATE_ASSIGNMENTS.filter((e) => e.template === "none").length;
    expect(schemaCount).toBe(SCHEMA_ROUTE_COUNT);
    expect(noneCount).toBe(NO_SCHEMA_ROUTE_COUNT);

    // Map shared server wrapper components to their source files for static template-declaration verification
    const SHARED_COMPONENTS: ReadonlyArray<{
      readonly symbol: string;
      readonly file: string;
      readonly template: string;
    }> = [
      { symbol: "HomeLandingWithCms", file: "app/components/home/HomeLandingWithCms.tsx", template: "home" },
      { symbol: "PricingWithCms", file: "app/components/pricing/PricingWithCms.tsx", template: "pricing" },
      { symbol: "FeaturesPageWithCms", file: "app/components/features/FeaturesPageWithCms.tsx", template: "features" },
      { symbol: "GeoFaqPage", file: "app/components/faq/GeoFaqPage.tsx", template: "faqHub" },
      { symbol: "GeoContactPage", file: "app/components/contact-us/GeoContactPage.tsx", template: "contact" },
      { symbol: "ManualCategoryRoute", file: "app/components/manual/ManualCategoryRoute.tsx", template: "userManual" },
    ];

    const sharedSourceBySymbol = new Map<string, string>();
    for (const shared of SHARED_COMPONENTS) {
      const src = fs.readFileSync(path.join(REPO_ROOT, shared.file), "utf8");
      expect(src).toContain("<PageSchema");
      expect(src).toContain(`template: "${shared.template}"`);
      sharedSourceBySymbol.set(shared.symbol, src);
    }

    for (const assignment of ROUTE_TEMPLATE_ASSIGNMENTS) {
      const pageSrc = fs.readFileSync(path.join(REPO_ROOT, assignment.routeFile), "utf8");

      if (assignment.template === "none") {
        expect(pageSrc).not.toContain("<PageSchema");
        expect(pageSrc).not.toContain("application/ld+json");
        if (assignment.routeFile === "app/pine-scripts-ai/page.tsx") {
          expect(pageSrc).toContain("disablePageSchema");
        }
        continue;
      }

      const matchingShared = SHARED_COMPONENTS.find(
        (shared) => shared.template === assignment.template && pageSrc.includes(shared.symbol),
      );
      const renderingSrc = matchingShared
        ? (sharedSourceBySymbol.get(matchingShared.symbol) ?? "")
        : pageSrc;

      expect(renderingSrc).toContain("<PageSchema");
      expect(renderingSrc).toContain(`template: "${assignment.template}"`);
      if (assignment.template === "article") {
        expect(renderingSrc).toContain(`variant: "${assignment.variant}"`);
      }
      if (assignment.routeFile === "app/resources/[slug]/page.tsx") {
        expect(renderingSrc).toContain('template: "article"');
        expect(renderingSrc).toContain('variant: "blogPost"');
      }
    }
  });

  it("Coverage Test 2: every type and property printed across all templates is allowed in ATTRIBUTE_TREE and never Drop/Skip/banned", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);
    const plans = await services.planCatalog.getAvailablePlans("global");

    const docs: Array<{ label: string; doc: JsonLdDocument | null }> = [
      { label: "site", doc: platform.buildSiteGraph() },
    ];

    const inputs: Array<{ label: string; input: PageSchemaInput }> = [
      {
        label: "home",
        input: {
          template: "home",
          page: { canonicalUrl: "https://www.pinegen.ai/", title: "Home", description: "Desc", region: "global" },
          currencyContext: LIVE_USD_CTX,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Feature 1"],
          faq: {
            set: "home",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "features",
        input: {
          template: "features",
          page: { canonicalUrl: "https://www.pinegen.ai/features", title: "Features", description: "Desc", region: "global" },
          sections: [{ id: "sec-1", title: "Section 1", description: "Summary 1." }],
        },
      },
      {
        label: "pricing",
        input: {
          template: "pricing",
          page: { canonicalUrl: "https://www.pinegen.ai/pricing", title: "Pricing", description: "Desc", region: "global" },
          currencyContext: LIVE_USD_CTX,
          pricing: DEFAULT_FAKE_LIVE_PRICING,
          plans,
          featureList: ["Feature 1"],
          faq: {
            set: "pricing",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "faqHub:owned",
        input: {
          template: "faqHub",
          page: {
            canonicalUrl: "https://www.pinegen.ai/help-center/frequently-asked-questions",
            title: "FAQ",
            description: "Desc",
            region: "global",
          },
          faq: {
            set: "hub",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "faqHub:unowned",
        input: {
          template: "faqHub",
          page: {
            canonicalUrl: "https://www.pinegen.ai/uk/frequently-asked-questions",
            title: "FAQ UK",
            description: "Desc",
            region: "uk",
          },
          faq: {
            set: "hub",
            servedLocale: "en",
            ownsFaq: false,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "contact",
        input: {
          template: "contact",
          page: {
            canonicalUrl: "https://www.pinegen.ai/help-center/contact-us",
            title: "Contact",
            description: "Desc",
            region: "global",
          },
          faq: {
            set: "contact",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "userManual",
        input: {
          template: "userManual",
          page: {
            canonicalUrl: "https://www.pinegen.ai/help-center/user-manual",
            title: "Manual",
            description: "Desc",
            region: "global",
            dateModified: "2026-10-15",
          },
          headline: "User Manual",
        },
      },
      {
        label: "about",
        input: {
          template: "about",
          page: {
            canonicalUrl: "https://www.pinegen.ai/about-us",
            title: "About",
            description: "Desc",
            region: "global",
          },
        },
      },
      {
        label: "info",
        input: {
          template: "info",
          page: {
            canonicalUrl: "https://www.pinegen.ai/earn-credit",
            title: "Earn Credits",
            description: "Desc",
            region: "global",
            dateModified: "2026-02-20",
          },
          faq: {
            set: "referral",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "collection",
        input: {
          template: "collection",
          page: {
            canonicalUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
            title: "Strategies",
            description: "Desc",
            region: "global",
          },
          categoryName: "Pine Script Strategies",
          posts: [
            {
              title: "Post 1",
              url: "https://www.pinegen.ai/resources/pine-script-strategies/post-1",
            },
          ],
        },
      },
      {
        label: "article:blogPost",
        input: {
          template: "article",
          variant: "blogPost",
          page: {
            canonicalUrl: "https://www.pinegen.ai/resources/pine-script-strategies/post-1",
            title: "Post 1",
            description: "Desc",
            region: "global",
          },
          headline: "Post 1 Headline",
          image: "https://www.pinegen.ai/og.png?v=20250330",
          datePublished: "2026-10-01",
          dateModified: "2026-10-10",
          author: {
            kind: "person",
            pageUrl: "https://www.pinegen.ai/resources/authors/alex-trader",
            name: "Alex Trader",
          },
          categoryName: "Pine Script Strategies",
          categoryUrl: "https://www.pinegen.ai/resources/pine-script-strategies",
          articleSection: "Pine Script Strategies",
          faq: {
            set: "post",
            servedLocale: "en",
            ownsFaq: true,
            items: [{ question: "Q1?", answer: "A1." }],
          },
        },
      },
      {
        label: "article:guide",
        input: {
          template: "article",
          variant: "guide",
          page: {
            canonicalUrl: "https://www.pinegen.ai/learn-in-depth/pine-script-ai-fundamentals",
            title: "Guide 1",
            description: "Desc",
            region: "global",
          },
          headline: "Guide 1 Headline",
          datePublished: "2026-10-01",
          author: { kind: "name", name: "Jane Quant" },
        },
      },
      {
        label: "author:Person",
        input: {
          template: "author",
          page: {
            canonicalUrl: "https://www.pinegen.ai/resources/authors/alex-trader",
            title: "Alex Trader",
            description: "Desc",
            region: "global",
          },
          author: {
            type: "Person",
            name: "Alex Trader",
            bio: "Author bio",
            image: "https://cms.pinegen.ai/avatar.png",
            sameAs: ["https://x.com/alextrader"],
            jobTitle: "Quant Author",
          },
          posts: [
            {
              title: "Post 1",
              url: "https://www.pinegen.ai/resources/pine-script-strategies/post-1",
            },
          ],
        },
      },
      {
        label: "author:Organization",
        input: {
          template: "author",
          page: {
            canonicalUrl: "https://www.pinegen.ai/resources/authors/research-desk",
            title: "Research Desk",
            description: "Desc",
            region: "global",
          },
          author: {
            type: "Organization",
            name: "Research Desk",
          },
        },
      },
    ];

    for (const entry of inputs) {
      docs.push({ label: entry.label, doc: await platform.buildPageGraph(entry.input) });
    }

    for (const { label, doc } of docs) {
      expect(doc).not.toBeNull();
      const graph = doc?.["@graph"] ?? [];
      expect(graph.length).toBeGreaterThan(0);

      for (const topNode of graph) {
        const collected: Array<{ obj: JsonLd; inline: boolean }> = [];
        collectTypedObjects(topNode, collected, true);

        for (const { obj, inline } of collected) {
          const typeName = obj["@type"] as string;
          expect(BANNED_TYPES).not.toContain(typeName);
          const presentBannedProps = bannedPropertiesFor(obj).filter((prop) => prop in obj);
          expect(presentBannedProps).toEqual([]);

          const specNames = NODE_TYPE_TO_SPEC_NAMES[typeName];
          const allowedProps = new Set<string>(
            INLINE_CHILD_ALLOWED_PROPS[typeName] ?? [],
          );
          if (specNames && !inline) {
            for (const prop of allowedPropertiesForSpecNodes(specNames)) {
              allowedProps.add(prop);
            }
          } else if (specNames && inline) {
            for (const prop of allowedPropertiesForSpecNodes(specNames)) {
              allowedProps.add(prop);
            }
          }

          expect(allowedProps.size).toBeGreaterThan(0);

          for (const key of Object.keys(obj)) {
            if (key === "@type") continue;
            if (!allowedProps.has(key)) {
              throw new Error(
                `[${label}] Unexpected property "${typeName}.${key}" not covered by ATTRIBUTE_TREE`,
              );
            }
          }
        }
      }
    }
  });

  it("Coverage Test 3: no 'use client' file imports @/lib/schema or rates.server", () => {
    const sourceFiles = [
      ...walkFiles(path.join(REPO_ROOT, "app"), (f) => /\.(ts|tsx)$/.test(f)),
      ...walkFiles(path.join(REPO_ROOT, "components"), (f) => /\.(ts|tsx)$/.test(f)),
      ...walkFiles(path.join(REPO_ROOT, "lib"), (f) => /\.(ts|tsx)$/.test(f) && !f.includes("__tests__")),
    ];

    const clientDirective = /^\s*(?:\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*(["'])use client\1/m;
    const forbiddenImports = /(?:from|import\()\s*["'](?:@\/lib\/schema(?:\/[^"']*)?|.*rates\.server[^"']*)["']/;

    const offenders: string[] = [];
    for (const file of sourceFiles) {
      const text = fs.readFileSync(file, "utf8");
      if (!clientDirective.test(text.slice(0, 500))) continue;
      if (forbiddenImports.test(text)) {
        offenders.push(path.relative(REPO_ROOT, file));
      }
    }

    expect(offenders).toEqual([]);
  });

  it("Coverage Test 4: deleted legacy schema modules are gone and nothing outside archive/ imports them (P9-1)", () => {
    const deletedFiles = [
      "lib/seo/schema.ts",
      "app/lib/schema/aeo.ts",
      "app/lib/schema/__tests__/aeo.test.ts",
      "lib/faq/buildFaqAeoGraph.ts",
      "lib/faq/buildInlineFaqAeoGraph.ts",
      "lib/__tests__/faq-aeo-graph.test.ts",
    ];
    for (const relPath of deletedFiles) {
      expect(fs.existsSync(path.join(REPO_ROOT, relPath))).toBe(false);
    }

    const scanRoots = ["app", "lib", "components", "config", "scripts", "test"];
    const sourceFiles = scanRoots.flatMap((dir) =>
      walkFiles(path.join(REPO_ROOT, dir), (f) => /\.(ts|tsx|js|jsx|mjs|cjs|ps1)$/.test(f)),
    );

    const forbiddenPatterns = [
      /from\s+["']@\/lib\/seo\/schema["']/,
      /from\s+["']@\/app\/lib\/schema\/aeo["']/,
      /from\s+["'][^"']*buildFaqAeoGraph["']/,
      /from\s+["'][^"']*buildInlineFaqAeoGraph["']/,
      /\bimport\b[^;]*\b(?:buildFaqPageSchema|generateRegionalServiceSchema|getAeoLocaleCode)\b/,
    ];

    const offenders: string[] = [];
    for (const file of sourceFiles) {
      const rel = path.relative(REPO_ROOT, file).split(path.sep).join("/");
      if (rel === "lib/schema/spec/attributeTree.ts" || rel.includes("attributeTreeCoverage.test.ts")) {
        continue;
      }
      const text = fs.readFileSync(file, "utf8");
      if (forbiddenPatterns.some((pattern) => pattern.test(text))) {
        offenders.push(rel);
      }
    }

    expect(offenders).toEqual([]);
  });
});
