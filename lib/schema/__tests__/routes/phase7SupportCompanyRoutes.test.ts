/** @jest-environment node */
/**
 * Phase 7 verification tests for FAQ hub (15), Contact (15), User Manual (12), About (1),
 * and Info (6) — 49 routes total — plus `/referrals` redirect cleanup, E4 manual `og:image`,
 * and removal of legacy FAQ/About builders & private `stripHtml` copies
 * (spec: A6.7 · A9 · A10 · D3 · E4 · N23 · N26 · S1 · S2 · S3 · S9 · S18 · S19 · S23 · S25 · Phase 7).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ogImagePath } from "@/app/lib/ogImage";
import type { RegionCode } from "@/config/regions";
import {
  ABOUT_PAGE_FALLBACK_SEO,
  getContactFallbackSeo,
  getFaqHubFallbackSeo,
  getUserManualFallbackSeo,
  normalizeSchemaIsoDate,
} from "@/lib/cms/support-route-seo-defaults";
import { getInitialFaqCategoryItems } from "@/lib/faq/initialFaqCategory";
import { getReferralInlineFaqItems } from "@/lib/faq/inlineFaqDefaults";
import type { FAQData } from "@/lib/faq/types";
import { getSchemaPlatform, type JsonLd, type JsonLdDocument } from "@/lib/schema";
import { ROUTE_TEMPLATE_ASSIGNMENTS } from "@/lib/schema/spec/routeTemplates";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";

const REPO_ROOT = resolve(__dirname, "../../../..");

const ALL_15_SUPPORT_REGIONS: readonly RegionCode[] = [
  "global",
  "ae",
  "au",
  "ca",
  "fr",
  "nl",
  "ph",
  "pl",
  "sa",
  "sg",
  "th",
  "tr",
  "uk",
  "us",
  "za",
];

const ALL_12_MANUAL_REGIONS: readonly RegionCode[] = [
  "global",
  "ae",
  "ca",
  "fr",
  "nl",
  "ph",
  "pl",
  "sa",
  "th",
  "tr",
  "us",
  "za",
];

function findByType(doc: JsonLdDocument | null, type: string): JsonLd | undefined {
  return doc?.["@graph"].find((node) => node["@type"] === type);
}

const GLOBAL_HUB_DATA: FAQData = {
  categories: [
    { id: 1, name: "Empty First", slug: "empty-first", order: 0 },
    { id: 2, name: "Getting Started", slug: "getting-started", order: 1 },
    { id: 3, name: "Billing", slug: "billing", order: 2 },
  ],
  faqsByCategory: {
    "empty-first": [],
    "getting-started": [
      {
        id: 101,
        question: "What is PineGen AI?",
        answer: "<p>An <strong>AI Pine Script</strong> generator for TradingView.</p>",
      },
      {
        id: 102,
        question: "Does it support **Pine Script v6**?",
        answer: "Yes, **Pine Script v6** is supported out of the box.",
      },
    ],
    billing: [
      {
        id: 201,
        question: "Can I cancel anytime?",
        answer: "<p>Yes, cancel from billing settings.</p>",
      },
    ],
  },
};

const FRENCH_HUB_DATA: FAQData = {
  categories: [
    { id: 10, name: "Démarrage", slug: "demarrage", order: 1 },
    { id: 11, name: "Facturation", slug: "facturation", order: 2 },
  ],
  faqsByCategory: {
    demarrage: [
      {
        id: 301,
        question: "Qu'est-ce que PineGen AI ?",
        answer: "<p>Un générateur de <b>Pine Script</b> par IA pour TradingView.</p>",
      },
    ],
    facturation: [
      {
        id: 302,
        question: "Puis-je annuler ?",
        answer: "Oui, à tout moment.",
      },
    ],
  },
};

const GLOBAL_CONTACT_FAQS = [
  {
    question: "How fast does PineGen AI support reply?",
    answer: "<p>Most inquiries receive a reply within 24 hours.</p>",
  },
  {
    question: "Can I book a 1:1 call?",
    answer: "Yes, use the **booking link** on our contact page.",
  },
];

const FRENCH_CONTACT_FAQS = [
  {
    question: "Comment contacter le support PineGen AI ?",
    answer: "<p>Envoyez-nous un message via le formulaire de contact.</p>",
  },
];

function createPhase7Platform() {
  const services = createFakeServices({
    faqHub: {
      en: {
        payload: GLOBAL_HUB_DATA,
        meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
      },
      fr: {
        payload: FRENCH_HUB_DATA,
        meta: { requestedLocale: "fr", servedLocale: "fr", isFallback: false },
      },
    },
    contactCms: {
      en: {
        payload: {
          heroTitle: "CMS Hero Title That Must Not Appear In Schema",
          heroSubtitle: "CMS Hero Subtitle That Must Not Appear In Schema",
          faqItems: GLOBAL_CONTACT_FAQS,
        },
        meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
      },
      fr: {
        payload: {
          heroTitle: "Contactez-nous Hero",
          heroSubtitle: "Sous-titre Hero",
          faqItems: FRENCH_CONTACT_FAQS,
        },
        meta: { requestedLocale: "fr", servedLocale: "fr", isFallback: false },
      },
    },
    manualCms: {
      en: {
        payload: { h1: "User Manual" },
        meta: {
          requestedLocale: "en",
          servedLocale: "en",
          updatedAt: "2026-11-10T09:00:00Z",
          isFallback: false,
        },
      },
      fr: {
        payload: { h1: "Manuel PineGen AI" },
        meta: {
          requestedLocale: "fr",
          servedLocale: "fr",
          updatedAt: "2026-11-15T14:30:00Z",
          isFallback: false,
        },
      },
      tr: {
        payload: { h1: "User Manual" },
        meta: {
          requestedLocale: "tr",
          servedLocale: "en",
          updatedAt: "2026-11-10T09:00:00Z",
          isFallback: true,
        },
      },
      sa: {
        payload: { h1: "User Manual" },
        meta: {
          requestedLocale: "sa",
          servedLocale: "en",
          updatedAt: "2026-11-10T09:00:00Z",
          isFallback: true,
        },
      },
    },
  });
  return { services, platform: getSchemaPlatform(services) };
}

describe("Phase 7: FAQ hub (15), Contact (15), User manual (12), About (1), Info (6) — 49 routes", () => {
  describe("Golden graphs per Phase 7 template", () => {
    it("faqHub golden: emits a single FAQPage node (#webpage) + BreadcrumbList with plain-text initial-category questions", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build(
        "global",
        "/help-center/frequently-asked-questions",
      );
      const seo = getFaqHubFallbackSeo("global");
      const faq = await services.faq.resolve({
        set: "hub",
        region: "global",
        hubData: GLOBAL_HUB_DATA,
        servedLocale: "en",
      });

      const doc = await platform.buildPageGraph({
        template: "faqHub",
        page: {
          canonicalUrl,
          title: seo.title,
          description: seo.description,
          region: "global",
          servedLocale: faq.servedLocale,
        },
        faq,
        breadcrumbLabel: "FAQ",
      });

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "FAQPage",
            "@id": "https://www.pinegen.ai/help-center/frequently-asked-questions#webpage",
            url: "https://www.pinegen.ai/help-center/frequently-asked-questions",
            name: seo.title,
            description: seo.description,
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            breadcrumb: {
              "@id":
                "https://www.pinegen.ai/help-center/frequently-asked-questions#breadcrumb",
            },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: `https://www.pinegen.ai${ogImagePath}`,
              width: 1200,
              height: 630,
            },
            mainEntity: [
              {
                "@type": "Question",
                "@id":
                  "https://www.pinegen.ai/help-center/frequently-asked-questions#faq-question-101",
                name: "What is PineGen AI?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "An AI Pine Script generator for TradingView.",
                },
              },
              {
                "@type": "Question",
                "@id":
                  "https://www.pinegen.ai/help-center/frequently-asked-questions#faq-question-102",
                name: "Does it support Pine Script v6?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Yes, Pine Script v6 is supported out of the box.",
                },
              },
            ],
          },
          {
            "@type": "BreadcrumbList",
            "@id":
              "https://www.pinegen.ai/help-center/frequently-asked-questions#breadcrumb",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.pinegen.ai/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "FAQ",
                item: "https://www.pinegen.ai/help-center/frequently-asked-questions",
              },
            ],
          },
        ],
      });
    });

    it("contact golden: emits ContactPage (about -> #organization, hasPart -> #faq) + BreadcrumbList + FAQPage", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build("global", "/help-center/contact-us");
      const seo = getContactFallbackSeo("global");
      const faq = await services.faq.resolve({
        set: "contact",
        region: "global",
        rawItems: GLOBAL_CONTACT_FAQS,
        servedLocale: "en",
      });

      const doc = await platform.buildPageGraph({
        template: "contact",
        page: {
          canonicalUrl,
          title: seo.title,
          description: seo.description,
          region: "global",
          servedLocale: "en",
        },
        faq,
        breadcrumbLabel: "Contact us",
      });

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ContactPage",
            "@id": "https://www.pinegen.ai/help-center/contact-us#webpage",
            url: "https://www.pinegen.ai/help-center/contact-us",
            name: seo.title,
            description: seo.description,
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            breadcrumb: {
              "@id": "https://www.pinegen.ai/help-center/contact-us#breadcrumb",
            },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: `https://www.pinegen.ai${ogImagePath}`,
              width: 1200,
              height: 630,
            },
            about: { "@id": "https://www.pinegen.ai/#organization" },
            hasPart: { "@id": "https://www.pinegen.ai/help-center/contact-us#faq" },
          },
          {
            "@type": "BreadcrumbList",
            "@id": "https://www.pinegen.ai/help-center/contact-us#breadcrumb",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.pinegen.ai/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Contact us",
                item: "https://www.pinegen.ai/help-center/contact-us",
              },
            ],
          },
          {
            "@type": "FAQPage",
            "@id": "https://www.pinegen.ai/help-center/contact-us#faq",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/help-center/contact-us#webpage" },
            mainEntity: [
              {
                "@type": "Question",
                "@id": "https://www.pinegen.ai/help-center/contact-us#faq-question-7861c8a0",
                name: "How fast does PineGen AI support reply?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Most inquiries receive a reply within 24 hours.",
                },
              },
              {
                "@type": "Question",
                "@id": "https://www.pinegen.ai/help-center/contact-us#faq-question-909b10c3",
                name: "Can I book a 1:1 call?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Yes, use the booking link on our contact page.",
                },
              },
            ],
          },
        ],
      });
    });

    it("userManual golden: emits WebPage (mainEntity -> #manual) + BreadcrumbList + TechArticle", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build("global", "/help-center/user-manual");
      const seo = getUserManualFallbackSeo("global");
      const manual = await services.manual.getManual("global");

      const doc = await platform.buildPageGraph({
        template: "userManual",
        page: {
          canonicalUrl,
          title: seo.title,
          description: seo.description,
          region: "global",
          servedLocale: manual.servedLocale,
          dateModified: normalizeSchemaIsoDate(manual.updatedAt),
        },
        headline: manual.h1,
        manualDescription: seo.description,
        breadcrumbLabel: "User Manual",
      });

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": "https://www.pinegen.ai/help-center/user-manual#webpage",
            url: "https://www.pinegen.ai/help-center/user-manual",
            name: seo.title,
            description: seo.description,
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            breadcrumb: {
              "@id": "https://www.pinegen.ai/help-center/user-manual#breadcrumb",
            },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: `https://www.pinegen.ai${ogImagePath}`,
              width: 1200,
              height: 630,
            },
            mainEntity: { "@id": "https://www.pinegen.ai/help-center/user-manual#manual" },
            dateModified: "2026-11-10T09:00:00Z",
          },
          {
            "@type": "BreadcrumbList",
            "@id": "https://www.pinegen.ai/help-center/user-manual#breadcrumb",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.pinegen.ai/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "User Manual",
                item: "https://www.pinegen.ai/help-center/user-manual",
              },
            ],
          },
          {
            "@type": "TechArticle",
            "@id": "https://www.pinegen.ai/help-center/user-manual#manual",
            headline: "User Manual",
            description: seo.description,
            image: `https://www.pinegen.ai${ogImagePath}`,
            about: { "@id": "https://www.pinegen.ai/#softwareapplication" },
            author: { "@id": "https://www.pinegen.ai/#organization" },
            publisher: { "@id": "https://www.pinegen.ai/#organization" },
            dateModified: "2026-11-10T09:00:00Z",
            inLanguage: "en",
            mainEntityOfPage: {
              "@id": "https://www.pinegen.ai/help-center/user-manual#webpage",
            },
          },
        ],
      });
    });

    it("about golden: emits AboutPage (about & mainEntity -> #organization) + BreadcrumbList", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build("global", "/about-us");

      const doc = await platform.buildPageGraph({
        template: "about",
        page: {
          canonicalUrl,
          title: ABOUT_PAGE_FALLBACK_SEO.title,
          description: ABOUT_PAGE_FALLBACK_SEO.description,
          region: "global",
        },
        breadcrumbLabel: "About us",
      });

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "AboutPage",
            "@id": "https://www.pinegen.ai/about-us#webpage",
            url: "https://www.pinegen.ai/about-us",
            name: ABOUT_PAGE_FALLBACK_SEO.title,
            description: ABOUT_PAGE_FALLBACK_SEO.description,
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            breadcrumb: { "@id": "https://www.pinegen.ai/about-us#breadcrumb" },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: `https://www.pinegen.ai${ogImagePath}`,
              width: 1200,
              height: 630,
            },
            about: { "@id": "https://www.pinegen.ai/#organization" },
            mainEntity: { "@id": "https://www.pinegen.ai/#organization" },
          },
          {
            "@type": "BreadcrumbList",
            "@id": "https://www.pinegen.ai/about-us#breadcrumb",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.pinegen.ai/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "About us",
                item: "https://www.pinegen.ai/about-us",
              },
            ],
          },
        ],
      });
    });

    it("info golden (legal policy): emits WebPage with dateModified = lastUpdated and no FAQ", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build("global", "/privacy");

      const doc = await platform.buildPageGraph({
        template: "info",
        page: {
          canonicalUrl,
          title: "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
          description:
            "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
          region: "global",
          dateModified: normalizeSchemaIsoDate("2026-02-20"),
        },
        breadcrumbLabel: "Privacy Policy",
      });

      expect(doc).toEqual({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": "https://www.pinegen.ai/privacy#webpage",
            url: "https://www.pinegen.ai/privacy",
            name: "PineGen AI Privacy Policy | How We Collect, Use and Protect Your Data",
            description:
              "Read the PineGen AI privacy policy to understand how we collect, store, and protect data, including analytics, and user privacy rights.",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            breadcrumb: { "@id": "https://www.pinegen.ai/privacy#breadcrumb" },
            primaryImageOfPage: {
              "@type": "ImageObject",
              url: `https://www.pinegen.ai${ogImagePath}`,
              width: 1200,
              height: 630,
            },
            dateModified: "2026-02-20",
          },
          {
            "@type": "BreadcrumbList",
            "@id": "https://www.pinegen.ai/privacy#breadcrumb",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.pinegen.ai/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Privacy Policy",
                item: "https://www.pinegen.ai/privacy",
              },
            ],
          },
        ],
      });
    });

    it("info golden (/earn-credit): attaches the referral FAQPage from getReferralInlineFaqItems()", async () => {
      const { services, platform } = createPhase7Platform();
      const canonicalUrl = services.canonicalUrl.build("global", "/earn-credit");
      const faq = await services.faq.resolve({ set: "referral", region: "global" });

      const doc = await platform.buildPageGraph({
        template: "info",
        page: {
          canonicalUrl,
          title: "Earn Credit – Referral Program | PineGen AI",
          description:
            "Invite traders to PineGen AI and earn free credits. Share your referral link with friends, trading communities, or team members and get bonus credits automatically.",
          region: "global",
        },
        breadcrumbLabel: "Earn Credit",
        faq,
      });

      expect(doc).not.toBeNull();
      const webPage = findByType(doc, "WebPage");
      const faqSection = findByType(doc, "FAQPage");
      expect(webPage?.hasPart).toEqual({
        "@id": "https://www.pinegen.ai/earn-credit#faq",
      });
      const expectedQuestions = getReferralInlineFaqItems().map((item) => item.question);
      const schemaQuestions = ((faqSection?.mainEntity as JsonLd[]) ?? []).map(
        (node) => node.name,
      );
      expect(schemaQuestions).toEqual(expectedQuestions);
    });
  });

  describe("FAQ hub parity (S1), canonical URLs (S2), languages (S3), and D3 ownership (S23)", () => {
    it("schema questions equal the exact initial-category list rendered by FAQPageContent at load (S1)", async () => {
      const { services, platform } = createPhase7Platform();
      const renderedAtLoad = getInitialFaqCategoryItems(GLOBAL_HUB_DATA);
      const faq = await services.faq.resolve({
        set: "hub",
        region: "global",
        hubData: GLOBAL_HUB_DATA,
        servedLocale: "en",
      });

      const doc = await platform.buildPageGraph({
        template: "faqHub",
        page: {
          canonicalUrl: services.canonicalUrl.build(
            "global",
            "/help-center/frequently-asked-questions",
          ),
          ...getFaqHubFallbackSeo("global"),
          region: "global",
          servedLocale: faq.servedLocale,
        },
        faq,
      });

      const faqPage = findByType(doc, "FAQPage");
      const questions = (faqPage?.mainEntity as JsonLd[]) ?? [];
      expect(questions).toHaveLength(renderedAtLoad.length);
      expect(questions).toHaveLength(2);
      // Must NOT include the second non-empty category ("billing")
      expect(questions.map((q) => q.name)).not.toContain("Can I cancel anytime?");
    });

    it.each(ALL_15_SUPPORT_REGIONS)(
      "FAQ hub (%s) uses canonical /frequently-asked-questions (never /faq) and A9 language",
      async (region) => {
        const { services, platform } = createPhase7Platform();
        const canonicalUrl = services.canonicalUrl.build(
          region,
          "/help-center/frequently-asked-questions",
        );
        expect(canonicalUrl).not.toMatch(/\/faq$/);
        if (region === "global") {
          expect(canonicalUrl).toBe(
            "https://www.pinegen.ai/help-center/frequently-asked-questions",
          );
        } else {
          expect(canonicalUrl).toBe(
            `https://www.pinegen.ai/${region}/frequently-asked-questions`,
          );
        }

        const hubData = region === "fr" ? FRENCH_HUB_DATA : GLOBAL_HUB_DATA;
        const servedLocale = region === "fr" ? "fr" : "en";
        const faq = await services.faq.resolve({
          set: "hub",
          region,
          hubData,
          servedLocale,
        });

        const doc = await platform.buildPageGraph({
          template: "faqHub",
          page: {
            canonicalUrl,
            ...getFaqHubFallbackSeo(region),
            region,
            servedLocale: faq.servedLocale,
          },
          faq,
        });

        expect(doc).not.toBeNull();
        const pageNodes = (doc?.["@graph"] ?? []).filter(
          (node) => node["@type"] === "FAQPage" || node["@type"] === "WebPage",
        );
        // S23: always exactly ONE page node per FAQ hub page
        expect(pageNodes).toHaveLength(1);
        const pageNode = pageNodes[0];
        expect(pageNode["@id"]).toBe(`${canonicalUrl}#webpage`);
        expect(pageNode.url).toBe(canonicalUrl);
        // S3: never bare country code
        expect(["uk", "ae", "sa", "us", "au", "sg", "ca", "za", "ph", "th", "pl", "nl"]).not.toContain(
          pageNode.inLanguage,
        );

        // D3: global and localized French own FAQPage; English-fallback regions emit plain WebPage
        if (region === "global" || region === "fr") {
          expect(pageNode["@type"]).toBe("FAQPage");
          expect(Array.isArray(pageNode.mainEntity)).toBe(true);
        } else {
          expect(pageNode["@type"]).toBe("WebPage");
          expect(pageNode.mainEntity).toBeUndefined();
        }
      },
    );
  });

  describe("Contact page name === meta title (N26) and D3 FAQ ownership", () => {
    it.each(ALL_15_SUPPORT_REGIONS)(
      "Contact (%s) prints meta title & description (not CMS hero) and respects D3 FAQ ownership",
      async (region) => {
        const { services, platform } = createPhase7Platform();
        const canonicalUrl = services.canonicalUrl.build(region, "/help-center/contact-us");
        const metaSeo = getContactFallbackSeo(region);
        const rawItems = region === "fr" ? FRENCH_CONTACT_FAQS : GLOBAL_CONTACT_FAQS;
        const servedLocale = region === "fr" ? "fr" : "en";
        const faq = await services.faq.resolve({
          set: "contact",
          region,
          rawItems,
          servedLocale,
        });

        const doc = await platform.buildPageGraph({
          template: "contact",
          page: {
            canonicalUrl,
            title: metaSeo.title,
            description: metaSeo.description,
            region,
            servedLocale,
          },
          faq,
          breadcrumbLabel: "Contact us",
        });

        expect(doc).not.toBeNull();
        const contactPage = findByType(doc, "ContactPage");
        expect(contactPage?.name).toBe(metaSeo.title);
        expect(contactPage?.description).toBe(metaSeo.description);
        expect(contactPage?.name).not.toContain("Hero");
        expect(contactPage?.about).toEqual({ "@id": "https://www.pinegen.ai/#organization" });

        const faqSection = findByType(doc, "FAQPage");
        if (region === "global" || region === "fr") {
          expect(faqSection).toBeDefined();
          expect(contactPage?.hasPart).toEqual({ "@id": `${canonicalUrl}#faq` });
        } else {
          expect(faqSection).toBeUndefined();
          expect(contactPage?.hasPart).toBeUndefined();
        }
      },
    );
  });

  describe("User manual dates, languages (A9/N23), and E4 og:image", () => {
    it("French manual emits fr-FR, French H1, French breadcrumb, and real CMS updatedAt", async () => {
      const { services, platform } = createPhase7Platform();
      const manual = await services.manual.getManual("fr");
      const canonicalUrl = services.canonicalUrl.build("fr", "/help-center/user-manual");
      const seo = getUserManualFallbackSeo("fr");

      const doc = await platform.buildPageGraph({
        template: "userManual",
        page: {
          canonicalUrl,
          title: seo.title,
          description: seo.description,
          region: "fr",
          servedLocale: manual.servedLocale,
          dateModified: normalizeSchemaIsoDate(manual.updatedAt),
        },
        headline: manual.h1,
        manualDescription: seo.description,
        breadcrumbLabel: manual.h1,
      });

      const webPage = findByType(doc, "WebPage");
      const techArticle = findByType(doc, "TechArticle");
      const breadcrumb = findByType(doc, "BreadcrumbList");

      expect(webPage?.inLanguage).toBe("fr-FR");
      expect(webPage?.dateModified).toBe("2026-11-15T14:30:00Z");
      expect(techArticle?.inLanguage).toBe("fr-FR");
      expect(techArticle?.headline).toBe("Manuel PineGen AI");
      expect(techArticle?.dateModified).toBe("2026-11-15T14:30:00Z");
      expect((breadcrumb?.itemListElement as JsonLd[])?.[1]?.name).toBe("Manuel PineGen AI");
    });

    it.each(["tr", "sa"] as const)(
      "Manual on /%s emits inLanguage 'en' (A9) and preserves real CMS updatedAt",
      async (region) => {
        const { services, platform } = createPhase7Platform();
        const manual = await services.manual.getManual(region);
        const canonicalUrl = services.canonicalUrl.build(region, "/help-center/user-manual");
        const seo = getUserManualFallbackSeo(region);

        const doc = await platform.buildPageGraph({
          template: "userManual",
          page: {
            canonicalUrl,
            title: seo.title,
            description: seo.description,
            region,
            servedLocale: manual.servedLocale,
            dateModified: normalizeSchemaIsoDate(manual.updatedAt),
          },
          headline: manual.h1,
          manualDescription: seo.description,
          breadcrumbLabel: "User Manual",
        });

        const webPage = findByType(doc, "WebPage");
        const techArticle = findByType(doc, "TechArticle");
        expect(webPage?.inLanguage).toBe("en");
        expect(techArticle?.inLanguage).toBe("en");
        expect(techArticle?.dateModified).toBe("2026-11-10T09:00:00Z");
      },
    );

    it("omits dateModified when CMS has no updatedAt (never invents current time)", async () => {
      const services = createFakeServices({
        manualCms: {
          en: {
            payload: { h1: "User Manual" },
            meta: { requestedLocale: "en", servedLocale: "en", isFallback: false },
          },
        },
      });
      const platform = getSchemaPlatform(services);
      const manual = await services.manual.getManual("us");
      const canonicalUrl = services.canonicalUrl.build("us", "/help-center/user-manual");
      const seo = getUserManualFallbackSeo("us");

      const doc = await platform.buildPageGraph({
        template: "userManual",
        page: {
          canonicalUrl,
          title: seo.title,
          description: seo.description,
          region: "us",
          servedLocale: manual.servedLocale,
          dateModified: normalizeSchemaIsoDate(manual.updatedAt),
        },
        headline: manual.h1,
        manualDescription: seo.description,
        breadcrumbLabel: "User Manual",
      });

      const webPage = findByType(doc, "WebPage");
      const techArticle = findByType(doc, "TechArticle");
      expect(webPage?.inLanguage).toBe("en-US");
      expect(webPage?.dateModified).toBeUndefined();
      expect(techArticle?.dateModified).toBeUndefined();
    });

    it("global and US user manual metadata emit og:image (1200x630) and twitter.images (E4)", () => {
      const globalManualLayout = readFileSync(
        resolve(REPO_ROOT, "app/help-center/user-manual/layout.tsx"),
        "utf8",
      );
      expect(globalManualLayout).toContain("ogImagePath");
      expect(globalManualLayout).toContain("width: 1200");
      expect(globalManualLayout).toContain("height: 630");
      expect(globalManualLayout).toContain("images: [ogImagePath]");

      const usManualPage = readFileSync(
        resolve(REPO_ROOT, "app/us/user-manual/page.tsx"),
        "utf8",
      );
      expect(usManualPage).toContain("ogImagePath");
      expect(usManualPage).toContain("width: 1200");
      expect(usManualPage).toContain("height: 630");
      expect(usManualPage).toContain("images: [ogImagePath]");
    });
  });

  describe("Legal date normalizer and fallback SEO alignment with route metadata files", () => {
    it("normalizes ISO dates, ISO datetimes, and human dates cleanly while dropping empty/invalid values", () => {
      expect(normalizeSchemaIsoDate("2026-02-20")).toBe("2026-02-20");
      expect(normalizeSchemaIsoDate("2026-02-20T12:34:56Z")).toBe("2026-02-20T12:34:56Z");
      expect(normalizeSchemaIsoDate("2026-02-20 12:34:56")).toBe("2026-02-20");
      expect(normalizeSchemaIsoDate("February 20, 2026")).toBe("2026-02-20");
      expect(normalizeSchemaIsoDate("")).toBeUndefined();
      expect(normalizeSchemaIsoDate("   ")).toBeUndefined();
      expect(normalizeSchemaIsoDate("TBD")).toBeUndefined();
      expect(normalizeSchemaIsoDate(undefined)).toBeUndefined();
    });

    it("matches every FAQ hub, Contact, and User Manual route's fallback title and description verbatim", () => {
      for (const region of ALL_15_SUPPORT_REGIONS) {
        const faqMetaFile =
          region === "global"
            ? "app/help-center/frequently-asked-questions/layout.tsx"
            : `app/${region}/frequently-asked-questions/layout.tsx`;
        const faqSrc = readFileSync(resolve(REPO_ROOT, faqMetaFile), "utf8");
        const faqSeo = getFaqHubFallbackSeo(region);
        expect(faqSrc).toContain(faqSeo.title);
        expect(faqSrc).toContain(faqSeo.description);

        const contactMetaFile =
          region === "global"
            ? "app/help-center/contact-us/page.tsx"
            : `app/${region}/contact-us/layout.tsx`;
        const contactSrc = readFileSync(resolve(REPO_ROOT, contactMetaFile), "utf8");
        const contactSeo = getContactFallbackSeo(region);
        expect(contactSrc).toContain(contactSeo.title);
        expect(contactSrc).toContain(contactSeo.description);
      }

      for (const region of ALL_12_MANUAL_REGIONS) {
        const manualMetaFile =
          region === "global"
            ? "app/help-center/user-manual/layout.tsx"
            : region === "us"
              ? "app/us/user-manual/page.tsx"
              : `app/${region}/user-manual/layout.tsx`;
        const manualSrc = readFileSync(resolve(REPO_ROOT, manualMetaFile), "utf8");
        const manualSeo = getUserManualFallbackSeo(region);
        expect(manualSrc).toContain(manualSeo.title);
        expect(manualSrc).toContain(manualSeo.description);
      }
    });
  });

  describe("Coverage Test 1 for all 49 Phase 7 routes and legacy cleanup", () => {
    const PHASE_7_TEMPLATES = new Set([
      "faqHub",
      "contact",
      "userManual",
      "about",
      "info",
    ]);
    const phase7Routes = ROUTE_TEMPLATE_ASSIGNMENTS.filter((entry) =>
      PHASE_7_TEMPLATES.has(entry.template),
    );

    it("covers exactly 49 Phase 7 routes (15 faqHub + 15 contact + 12 userManual + 1 about + 6 info)", () => {
      expect(phase7Routes).toHaveLength(49);
      expect(phase7Routes.filter((r) => r.template === "faqHub")).toHaveLength(15);
      expect(phase7Routes.filter((r) => r.template === "contact")).toHaveLength(15);
      expect(phase7Routes.filter((r) => r.template === "userManual")).toHaveLength(12);
      expect(phase7Routes.filter((r) => r.template === "about")).toHaveLength(1);
      expect(phase7Routes.filter((r) => r.template === "info")).toHaveLength(6);
    });

    it("every Phase 7 route wires PageSchema for its assigned template", () => {
      const geoFaqSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/faq/GeoFaqPage.tsx"),
        "utf8",
      );
      expect(geoFaqSrc).toContain("<PageSchema");
      expect(geoFaqSrc).toContain('template: "faqHub"');
      expect(geoFaqSrc).not.toContain("buildFaqPageAeoGraph");

      const geoContactSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/contact-us/GeoContactPage.tsx"),
        "utf8",
      );
      expect(geoContactSrc).toContain("<PageSchema");
      expect(geoContactSrc).toContain('template: "contact"');
      expect(geoContactSrc).not.toContain("buildInlineFaqAeoGraph");

      const manualRouteSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/manual/ManualCategoryRoute.tsx"),
        "utf8",
      );
      expect(manualRouteSrc).toContain("<PageSchema");
      expect(manualRouteSrc).toContain('template: "userManual"');

      for (const assignment of phase7Routes) {
        const absPath = resolve(REPO_ROOT, assignment.routeFile);
        expect(existsSync(absPath)).toBe(true);
        const src = readFileSync(absPath, "utf8");

        if (assignment.template === "faqHub") {
          if (assignment.routeFile === "app/help-center/frequently-asked-questions/page.tsx") {
            expect(src).toContain("<PageSchema");
            expect(src).toContain('template: "faqHub"');
            expect(src).not.toContain("buildFaqPageAeoGraph");
          } else {
            expect(src).toContain("GeoFaqPage");
          }
        } else if (assignment.template === "contact") {
          expect(src).toContain("GeoContactPage");
        } else if (assignment.template === "userManual") {
          expect(src).toContain("ManualCategoryRoute");
        } else if (assignment.template === "about") {
          expect(src).not.toContain('"use client"');
          expect(src).not.toContain("generateAboutPageSchema");
          expect(src).toContain("<PageSchema");
          expect(src).toContain('template: "about"');
          expect(src).toContain("AboutUsPageClient");
        } else if (assignment.template === "info") {
          expect(src).toContain("<PageSchema");
          expect(src).toContain('template: "info"');
          expect(src).not.toContain("buildInlineFaqAeoGraph");
          expect(src).not.toContain("afterInteractive");
          expect(src).not.toContain('from "next/script"');
        }
      }
    });

    it("removes schema from /referrals redirect (S9), removes old About builder & private stripHtml copies", () => {
      const referralsSrc = readFileSync(
        resolve(REPO_ROOT, "app/referrals/page.tsx"),
        "utf8",
      );
      expect(referralsSrc).not.toContain("buildInlineFaqAeoGraph");
      expect(referralsSrc).not.toContain("getReferralInlineFaqItems");
      expect(referralsSrc).not.toContain("AeoJsonLd");
      expect(referralsSrc).not.toContain("PageSchema");

      const aboutClientSrc = readFileSync(
        resolve(REPO_ROOT, "app/components/about/AboutUsPageClient.tsx"),
        "utf8",
      );
      expect(aboutClientSrc).toContain('"use client"');
      expect(aboutClientSrc).not.toContain("generateAboutPageSchema");
      expect(aboutClientSrc).not.toContain("@/lib/schema");

      expect(existsSync(resolve(REPO_ROOT, "lib/faq/buildFaqAeoGraph.ts"))).toBe(false);
      expect(existsSync(resolve(REPO_ROOT, "lib/faq/buildInlineFaqAeoGraph.ts"))).toBe(false);

      const faqSchemaBuilderSrc = readFileSync(
        resolve(REPO_ROOT, "lib/faq/buildFaqSchema.ts"),
        "utf8",
      );
      expect(faqSchemaBuilderSrc).not.toContain("function htmlToPlainText");
      expect(faqSchemaBuilderSrc).not.toContain("function buildFaqPageSchema");
    });
  });
});
