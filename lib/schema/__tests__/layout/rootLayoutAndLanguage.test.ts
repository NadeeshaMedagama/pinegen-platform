/** @jest-environment node */
/**
 * Phase 5 tests: root layout site graph golden, `<html lang dir>` for every region and manual
 * route, and single-source hreflang verification across all 16 regions
 * (spec: A9 · D5 · D7 · S3 · S14 · S15 · S16 · N10 · N16 · Phase 5).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { regions, type RegionCode } from "@/config/regions";
import { SEO_INDEXABLE_REGIONS, SEO_X_DEFAULT_HREFLANG } from "@/config/seoConfig";
import { getSameAsLinks, SUPPORT_EMAIL } from "@/config/social-links";
import { getSchemaPlatform, LanguageService, type JsonLd } from "@/lib/schema";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";
import { buildLanguageAlternates, getHreflangForRegion } from "@/lib/seo/seo-utils";

const ORIGIN = "https://www.pinegen.ai";

const EXPECTED_REGIONS: ReadonlyArray<{
  readonly region: RegionCode;
  readonly pathPrefix: string;
  readonly lang: string;
  readonly dir: "ltr" | "rtl";
  readonly hreflang: string;
  readonly hasPricingSubpage: boolean;
}> = [
  { region: "global", pathPrefix: "", lang: "en", dir: "ltr", hreflang: "x-default", hasPricingSubpage: true },
  { region: "us", pathPrefix: "/us", lang: "en-US", dir: "ltr", hreflang: "en-US", hasPricingSubpage: true },
  { region: "uk", pathPrefix: "/uk", lang: "en-GB", dir: "ltr", hreflang: "en-GB", hasPricingSubpage: true },
  { region: "au", pathPrefix: "/au", lang: "en-AU", dir: "ltr", hreflang: "en-AU", hasPricingSubpage: true },
  { region: "sg", pathPrefix: "/sg", lang: "en-SG", dir: "ltr", hreflang: "en-SG", hasPricingSubpage: true },
  { region: "ar", pathPrefix: "/ar", lang: "ar", dir: "rtl", hreflang: "ar", hasPricingSubpage: false },
  { region: "tr", pathPrefix: "/tr", lang: "tr", dir: "ltr", hreflang: "tr", hasPricingSubpage: true },
  { region: "ca", pathPrefix: "/ca", lang: "en-CA", dir: "ltr", hreflang: "en-CA", hasPricingSubpage: true },
  { region: "sa", pathPrefix: "/sa", lang: "ar-SA", dir: "rtl", hreflang: "ar-SA", hasPricingSubpage: true },
  { region: "ae", pathPrefix: "/ae", lang: "en-AE", dir: "ltr", hreflang: "en-AE", hasPricingSubpage: true },
  { region: "za", pathPrefix: "/za", lang: "en-ZA", dir: "ltr", hreflang: "en-ZA", hasPricingSubpage: true },
  { region: "ph", pathPrefix: "/ph", lang: "en-PH", dir: "ltr", hreflang: "en-PH", hasPricingSubpage: true },
  { region: "th", pathPrefix: "/th", lang: "en-TH", dir: "ltr", hreflang: "en-TH", hasPricingSubpage: true },
  { region: "pl", pathPrefix: "/pl", lang: "en-PL", dir: "ltr", hreflang: "en-PL", hasPricingSubpage: true },
  { region: "nl", pathPrefix: "/nl", lang: "en-NL", dir: "ltr", hreflang: "en-NL", hasPricingSubpage: true },
  { region: "fr", pathPrefix: "/fr", lang: "fr-FR", dir: "ltr", hreflang: "fr-FR", hasPricingSubpage: true },
];

/** All 12 user-manual route paths (global + 11 regional copies; uk/au/sg/ar have none). */
const EXPECTED_MANUAL_PATHS: ReadonlyArray<{
  readonly pathname: string;
  readonly lang: string;
  readonly dir: "ltr" | "rtl";
}> = [
  { pathname: "/help-center/user-manual", lang: "en", dir: "ltr" },
  { pathname: "/us/user-manual", lang: "en-US", dir: "ltr" },
  { pathname: "/tr/user-manual", lang: "en", dir: "ltr" },
  { pathname: "/ca/user-manual", lang: "en-CA", dir: "ltr" },
  { pathname: "/sa/user-manual", lang: "en", dir: "ltr" },
  { pathname: "/ae/user-manual", lang: "en-AE", dir: "ltr" },
  { pathname: "/za/user-manual", lang: "en-ZA", dir: "ltr" },
  { pathname: "/ph/user-manual", lang: "en-PH", dir: "ltr" },
  { pathname: "/th/user-manual", lang: "en-TH", dir: "ltr" },
  { pathname: "/pl/user-manual", lang: "en-PL", dir: "ltr" },
  { pathname: "/nl/user-manual", lang: "en-NL", dir: "ltr" },
  { pathname: "/fr/user-manual", lang: "fr-FR", dir: "ltr" },
];

describe("Phase 5: root layout graph, <html lang dir>, and hreflang single source", () => {
  describe("Root layout site graph golden (D7 · S14 · S15 · S16 · N16)", () => {
    it("matches the spec's 'Script from the root layout' golden graph and drops the 4 legacy artifacts", () => {
      const services = createFakeServices({ siteOrigin: ORIGIN });
      const doc = getSchemaPlatform(services).buildSiteGraph();

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${ORIGIN}/#organization`,
            name: "PineGen AI",
            url: `${ORIGIN}/`,
            logo: {
              "@type": "ImageObject",
              url: `${ORIGIN}/logo-icon.png`,
              width: 1014,
              height: 1014,
            },
            description:
              "PineGen AI makes an AI tool that turns plain-English trading ideas into Pine Script v6 code for TradingView. It is a product of Ranga Technologies (Pvt) Ltd.",
            email: SUPPORT_EMAIL,
            sameAs: getSameAsLinks(),
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer support",
              email: SUPPORT_EMAIL,
              availableLanguage: "en",
              url: `${ORIGIN}/help-center/contact-us`,
            },
            parentOrganization: {
              "@type": "Organization",
              name: "Ranga Technologies (Pvt) Ltd",
              sameAs: "https://www.linkedin.com/company/rangatechnologies",
            },
          },
          {
            "@type": "WebSite",
            "@id": `${ORIGIN}/#website`,
            name: "PineGen AI",
            url: `${ORIGIN}/`,
            publisher: { "@id": `${ORIGIN}/#organization` },
            inLanguage: "en",
          },
        ],
      });

      const graph = (doc?.["@graph"] ?? []) as JsonLd[];
      const types = graph.map((node) => node["@type"]);
      const serialized = JSON.stringify(doc);

      // 1. No root SoftwareApplication
      expect(types).not.toContain("SoftwareApplication");
      // 2. No SearchAction / potentialAction
      expect(serialized).not.toContain("SearchAction");
      expect(graph[1]).not.toHaveProperty("potentialAction");
      // 3. No Organization.inLanguage
      expect(graph[0]).not.toHaveProperty("inLanguage");
      // 4. No 0-999 USD offers
      expect(serialized).not.toContain("AggregateOffer");
      expect(serialized).not.toContain('"Offer"');
      expect(serialized).not.toContain('"999"');
      // Discord stays out of sameAs (D7)
      expect(serialized).not.toContain("discord.gg");
    });

    it("wires app/layout.tsx to getSchemaPlatform().buildSiteGraph(), AeoJsonLd, and LanguageService.htmlAttributes()", () => {
      const layoutSource = readFileSync(resolve("app/layout.tsx"), "utf8");

      expect(layoutSource).not.toContain("buildRootAeoGraph");
      expect(layoutSource).not.toContain("./lib/schema/aeo");
      expect(layoutSource).toContain('from "@/lib/schema"');
      expect(layoutSource).toContain("getSchemaPlatform().buildSiteGraph()");
      expect(layoutSource).toContain("<AeoJsonLd");
      expect(layoutSource).toContain("htmlAttributes(");
      expect(layoutSource).not.toContain('if (region === "ar")');
    });
  });

  describe("<html lang> and dir for every region path and every manual path (A9)", () => {
    const language = new LanguageService();

    it.each(EXPECTED_REGIONS)(
      "resolves lang=$lang and dir=$dir for region $region marketing routes",
      ({ pathPrefix, lang, dir, hasPricingSubpage }) => {
        const homePath = pathPrefix || "/";
        expect(language.htmlAttributes(homePath)).toEqual({ lang, dir });

        if (hasPricingSubpage) {
          const prefix = pathPrefix || "";
          const faqPath = prefix
            ? `${prefix}/frequently-asked-questions`
            : "/help-center/frequently-asked-questions";
          const contactPath = prefix
            ? `${prefix}/contact-us`
            : "/help-center/contact-us";

          expect(language.htmlAttributes(`${prefix}/pricing`)).toEqual({ lang, dir });
          expect(language.htmlAttributes(`${prefix}/features`)).toEqual({ lang, dir });
          expect(language.htmlAttributes(faqPath)).toEqual({ lang, dir });
          expect(language.htmlAttributes(contactPath)).toEqual({ lang, dir });
          expect(language.htmlAttributes(`${prefix}/pricing?plan=pro#compare`)).toEqual({
            lang,
            dir,
          });
        }
      },
    );

    it.each(EXPECTED_MANUAL_PATHS)(
      "resolves lang=$lang and dir=$dir for manual path $pathname",
      ({ pathname, lang, dir }) => {
        expect(language.htmlAttributes(pathname)).toEqual({ lang, dir });
        expect(language.htmlAttributes(`${pathname}?section=intro#top`)).toEqual({
          lang,
          dir,
        });
      },
    );

    it("resolves lang='en' and dir='ltr' for global content, company, and empty pathnames", () => {
      const globalPaths = [
        "",
        "/",
        "/about-us",
        "/privacy",
        "/refund",
        "/terms-and-conditions",
        "/earn-credit",
        "/partner-program",
        "/help-center/support",
        "/resources",
        "/resources/pine-script-strategies",
        "/resources/pine-script-strategies/ema-crossover",
        "/learn-in-depth/pine-script-ai-fundamentals",
        "/resources/authors/alex-trader",
      ];

      for (const pathname of globalPaths) {
        expect(language.htmlAttributes(pathname)).toEqual({ lang: "en", dir: "ltr" });
      }
    });
  });

  describe("Hreflang single source of truth across all 16 regions (A9 · P0-9)", () => {
    const language = new LanguageService();

    it("proves LanguageService.hreflangFor, getHreflangForRegion, regions[r].hreflang, and buildLanguageAlternates agree for every region", () => {
      // Global region stays x-default
      expect(language.hreflangFor("global")).toBe(SEO_X_DEFAULT_HREFLANG);
      expect(regions.global.hreflang).toBe(SEO_X_DEFAULT_HREFLANG);

      const homeAlternates = buildLanguageAlternates("/", { origin: ORIGIN });
      expect(homeAlternates[SEO_X_DEFAULT_HREFLANG]).toBe(`${ORIGIN}/`);
      expect(homeAlternates.en).toBe(`${ORIGIN}/`);

      const pricingAlternates = buildLanguageAlternates("/pricing", { origin: ORIGIN });
      expect(pricingAlternates[SEO_X_DEFAULT_HREFLANG]).toBe(`${ORIGIN}/pricing`);
      expect(pricingAlternates.en).toBe(`${ORIGIN}/pricing`);
      expect(pricingAlternates.ar).toBeUndefined();

      for (const region of SEO_INDEXABLE_REGIONS) {
        const expectedHreflang = regions[region].hreflang;
        expect(getHreflangForRegion(region)).toBe(expectedHreflang);
        expect(language.hreflangFor(region)).toBe(expectedHreflang);

        // Home hreflang points to the region's home URL
        expect(homeAlternates[expectedHreflang]).toBe(`${ORIGIN}/${region}`);

        // Regional marketing sub-pages (all except /ar) point to /{region}/pricing
        if (region !== "ar") {
          expect(pricingAlternates[expectedHreflang]).toBe(`${ORIGIN}/${region}/pricing`);
        }

        // Consistency across schema inLanguage, <html lang>, and hreflang on non-manual regional pages
        expect(language.contentLanguage(region, "home")).toBe(expectedHreflang);
        expect(language.htmlAttributes(`/${region}`).lang).toBe(expectedHreflang);
      }

      // Exact total counts: x-default + en + 15 geo regions = 17 on home; 16 on /pricing (no /ar/pricing)
      expect(Object.keys(homeAlternates)).toHaveLength(17);
      expect(Object.keys(pricingAlternates)).toHaveLength(16);
    });
  });
});
