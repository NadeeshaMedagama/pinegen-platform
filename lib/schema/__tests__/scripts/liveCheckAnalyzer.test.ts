/** @jest-environment node */
/**
 * Hermetic tests for `scripts/schema/liveCheckAnalyzer.ts` (spec: A10 Live column · Phase 9 step 3).
 * Uses static HTML & XML fixtures only — never calls the network.
 */
import {
  buildRequestHeaders,
  parseArgs,
} from "@/scripts/schema/live-check";
import {
  analyzeLivePage,
  checkNotFoundPage,
  extractHtmlPageFacts,
  formatLiveCheckMarkdownReport,
  parseSitemapXml,
} from "@/scripts/schema/liveCheckAnalyzer";

const SITE_ORIGIN = "https://www.pinegen.ai";

const VALID_ROOT_SCRIPT = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.pinegen.ai/#organization",
      name: "PineGen AI",
      url: "https://www.pinegen.ai/",
      logo: {
        "@type": "ImageObject",
        url: "https://www.pinegen.ai/logo-icon.png",
        width: 1014,
        height: 1014,
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://www.pinegen.ai/#website",
      url: "https://www.pinegen.ai/",
      name: "PineGen AI",
      publisher: { "@id": "https://www.pinegen.ai/#organization" },
    },
  ],
});

function buildHtml(options: {
  canonical: string;
  lang?: string;
  title: string;
  h1: string;
  body?: string;
  robots?: string;
  hreflangs?: Array<{ hreflang: string; href: string }>;
  pageSchema?: unknown;
}): string {
  const hreflangTags = (options.hreflangs ?? [])
    .map((h) => `<link rel="alternate" hreflang="${h.hreflang}" href="${h.href}" />`)
    .join("\n");
  const pageScript = options.pageSchema
    ? `<script id="schema-page" type="application/ld+json">${JSON.stringify(options.pageSchema)}</script>`
    : "";
  return `<!DOCTYPE html>
<html lang="${options.lang ?? "en"}" dir="ltr">
  <head>
    <title>${options.title}</title>
    <link rel="canonical" href="${options.canonical}" />
    ${options.robots ? `<meta name="robots" content="${options.robots}" />` : ""}
    ${hreflangTags}
    <script id="organization-ldjson" type="application/ld+json">${VALID_ROOT_SCRIPT}</script>
  </head>
  <body>
    ${pageScript}
    <h1>${options.h1}</h1>
    ${options.body ?? ""}
  </body>
</html>`;
}

describe("Phase 9 liveCheckAnalyzer (hermetic)", () => {
  it("parses both <urlset> and <sitemapindex> XML documents", () => {
    const indexXml = `<?xml version="1.0"?><sitemapindex><sitemap><loc>https://www.pinegen.ai/sitemap-1.xml</loc></sitemap></sitemapindex>`;
    expect(parseSitemapXml(indexXml)).toEqual({
      urls: [],
      childSitemaps: ["https://www.pinegen.ai/sitemap-1.xml"],
    });

    const urlsetXml = `<?xml version="1.0"?><urlset><url><loc>https://www.pinegen.ai/</loc></url><url><loc>https://www.pinegen.ai/pricing</loc></url></urlset>`;
    expect(parseSitemapXml(urlsetXml)).toEqual({
      urls: ["https://www.pinegen.ai/", "https://www.pinegen.ai/pricing"],
      childSitemaps: [],
    });
  });

  it("passes a clean page matching canonical, title, H1, language, visible FAQ, references, and ATTRIBUTE_TREE", () => {
    const canonical = "https://www.pinegen.ai/help-center/contact-us";
    const html = buildHtml({
      canonical,
      lang: "en",
      title: "Contact Us | PineGen AI Support",
      h1: "Contact Us",
      body: "<p>How fast do you reply?</p><p>Within 24 hours.</p>",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ContactPage",
            "@id": `${canonical}#webpage`,
            url: canonical,
            name: "Contact Us | PineGen AI Support",
            description: "Reach PineGen AI support.",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            about: { "@id": "https://www.pinegen.ai/#organization" },
            breadcrumb: { "@id": `${canonical}#breadcrumb` },
            hasPart: { "@id": `${canonical}#faq` },
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${canonical}#breadcrumb`,
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/" },
              { "@type": "ListItem", position: 2, name: "Contact us", item: canonical },
            ],
          },
          {
            "@type": "FAQPage",
            "@id": `${canonical}#faq`,
            inLanguage: "en",
            isPartOf: { "@id": `${canonical}#webpage` },
            mainEntity: [
              {
                "@type": "Question",
                "@id": `${canonical}#faq-question-1`,
                name: "How fast do you reply?",
                acceptedAnswer: { "@type": "Answer", text: "Within 24 hours." },
              },
            ],
          },
        ],
      },
    });

    const result = analyzeLivePage({
      url: canonical,
      status: 200,
      html,
      siteOrigin: SITE_ORIGIN,
    });

    expect(result.issues).toEqual([]);
    expect(result.faqSetKey).toBe("contact");
    expect(result.faqFingerprint).toBeTruthy();

    // Regional page repeating identical global English FAQ triggers D3 owner error
    const ukCanonical = "https://www.pinegen.ai/uk/contact-us";
    const ukHtml = buildHtml({
      canonical: ukCanonical,
      lang: "en-GB",
      title: "Contact UK",
      h1: "Contact UK",
      body: "<p>How fast do you reply?</p>",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "ContactPage",
            "@id": `${ukCanonical}#webpage`,
            url: ukCanonical,
            name: "Contact UK",
            description: "UK contact.",
            inLanguage: "en-GB",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            hasPart: { "@id": `${ukCanonical}#faq` },
          },
          {
            "@type": "FAQPage",
            "@id": `${ukCanonical}#faq`,
            inLanguage: "en-GB",
            isPartOf: { "@id": `${ukCanonical}#webpage` },
            mainEntity: [
              {
                "@type": "Question",
                "@id": `${ukCanonical}#faq-question-1`,
                name: "How fast do you reply?",
                acceptedAnswer: { "@type": "Answer", text: "Within 24 hours." },
              },
            ],
          },
        ],
      },
    });
    const globalMap = new Map<string, string>([["contact", result.faqFingerprint!]]);
    const ukResult = analyzeLivePage({
      url: ukCanonical,
      status: 200,
      html: ukHtml,
      siteOrigin: SITE_ORIGIN,
      globalFaqFingerprints: globalMap,
    });
    expect(ukResult.issues.some((i) => i.check === "faq-owner")).toBe(true);
  });

  it("flags banned types, missing H1 match, broken references, relative images, and not-found page schema leaks", () => {
    const canonical = "https://www.pinegen.ai/resources/pinegen-ai-blogs/sample";
    const badHtml = buildHtml({
      canonical,
      lang: "en",
      title: "SEO Title",
      h1: "Visible Post H1",
      body: `<a href="/resources/authors/alex-quant">Alex Quant</a>`,
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${canonical}#webpage`,
            url: canonical,
            name: "SEO Title",
            description: "Desc",
            inLanguage: "ae",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            mainEntity: { "@id": `${canonical}#missing-node` },
          },
          {
            "@type": "BlogPosting",
            "@id": `${canonical}#article`,
            url: canonical,
            headline: "Wrong SEO Headline",
            image: "/uploads/relative.png",
            inLanguage: "en",
          },
          {
            "@type": "HowTo",
            name: "Banned HowTo",
          },
        ],
      },
    });

    const facts = extractHtmlPageFacts(badHtml);
    expect(facts.authorLinks).toEqual(["/resources/authors/alex-quant"]);

    const res = analyzeLivePage({
      url: canonical,
      status: 200,
      html: badHtml,
      siteOrigin: SITE_ORIGIN,
    });
    const checks = new Set(res.issues.map((i) => i.check));
    expect(checks.has("banned")).toBe(true);
    expect(checks.has("h1")).toBe(true);
    expect(checks.has("images")).toBe(true);
    expect(checks.has("language")).toBe(true);
    expect(checks.has("references")).toBe(true);

    // Not-found check: real HTTP 404 (clean root script only), soft-404 HTTP 200 -> error, leaking page schema -> error
    const cleanNotFound = checkNotFoundPage({
      url: "https://www.pinegen.ai/resources/pinegen-ai-blogs/missing",
      status: 404,
      html: buildHtml({ canonical: "", title: "404", h1: "404 Not Found" }),
      siteOrigin: SITE_ORIGIN,
    });
    expect(cleanNotFound.issues).toEqual([]);

    const softNotFound = checkNotFoundPage({
      url: "https://www.pinegen.ai/resources/pinegen-ai-blogs/missing",
      status: 200,
      html: buildHtml({ canonical: "", title: "404", h1: "404 Not Found" }),
      siteOrigin: SITE_ORIGIN,
    });
    expect(softNotFound.issues.some((i) => i.check === "not-found-status")).toBe(true);

    const leakingNotFound = checkNotFoundPage({
      url: "https://www.pinegen.ai/resources/pinegen-ai-blogs/missing",
      status: 404,
      html: badHtml,
      siteOrigin: SITE_ORIGIN,
    });
    expect(leakingNotFound.issues).toHaveLength(1);
    expect(leakingNotFound.issues[0]?.check).toBe("not-found");

    // Sitemap redirect check (spec check 12)
    const redirectedRes = analyzeLivePage({
      url: canonical,
      status: 200,
      redirected: true,
      html: buildHtml({ canonical, title: "SEO Title", h1: "Visible Post H1" }),
      siteOrigin: SITE_ORIGIN,
    });
    expect(redirectedRes.issues.some((i) => i.check === "sitemap-redirect")).toBe(true);
  });

  it("formats Markdown report listing offer-vs-card browser comparison as manual", () => {
    const md = formatLiveCheckMarkdownReport({
      sitemapUrl: "https://www.pinegen.ai/sitemap.xml",
      generatedAt: "2026-11-21T00:00:00.000Z",
      totalUrls: 1,
      results: [
        {
          url: "https://www.pinegen.ai/pricing",
          status: 200,
          canonical: "https://www.pinegen.ai/pricing",
          issues: [],
          faqSetKey: "pricing",
          faqFingerprint: null,
          authorLinks: [],
          hasOffers: true,
        },
      ],
      notFoundResults: [],
      authorLinkResults: [],
    });

    expect(md).toContain("# PineGen AI · Live Schema Check Report");
    expect(md).toContain("## Manual Checks");
    expect(md).toContain("manual");
    expect(md).toContain("https://www.pinegen.ai/pricing");
  });

  it("catches dangling #softwareapplication refs, multi-type banned nodes, and features ItemList / featureList mismatches", () => {
    const aboutCanonical = "https://www.pinegen.ai/about-us";
    const badAboutHtml = buildHtml({
      canonical: aboutCanonical,
      lang: "en",
      title: "About PineGen AI",
      h1: "About PineGen AI",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["AboutPage", "Service"],
            "@id": `${aboutCanonical}#webpage`,
            url: aboutCanonical,
            name: "About PineGen AI",
            description: "About us",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            mainEntity: { "@id": "https://www.pinegen.ai/#softwareapplication" },
          },
        ],
      },
    });

    const aboutRes = analyzeLivePage({
      url: aboutCanonical,
      status: 200,
      html: badAboutHtml,
      siteOrigin: SITE_ORIGIN,
    });
    const aboutChecks = new Set(aboutRes.issues.map((i) => i.check));
    expect(aboutChecks.has("banned")).toBe(true);
    expect(aboutChecks.has("references")).toBe(true);

    const featuresCanonical = "https://www.pinegen.ai/features";
    const badFeaturesHtml = buildHtml({
      canonical: featuresCanonical,
      lang: "en",
      title: "Features | PineGen AI",
      h1: "PineGen AI Features",
      body: "<section><h2>Instant Generation</h2></section>",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${featuresCanonical}#webpage`,
            url: featuresCanonical,
            name: "Features | PineGen AI",
            description: "All features",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            mainEntity: { "@id": "https://www.pinegen.ai/#softwareapplication" },
            hasPart: { "@id": `${featuresCanonical}#features-list` },
          },
          {
            "@type": "SoftwareApplication",
            "@id": "https://www.pinegen.ai/#softwareapplication",
            name: "PineGen AI",
            url: "https://www.pinegen.ai/",
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            featureList: ["Wrong Order Feature"],
          },
          {
            "@type": "ItemList",
            "@id": `${featuresCanonical}#features-list`,
            name: "PineGen AI Features",
            numberOfItems: 2,
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Instant Generation" },
              { "@type": "ListItem", position: 2, name: "Missing From Server HTML" },
            ],
          },
        ],
      },
    });

    const featuresRes = analyzeLivePage({
      url: featuresCanonical,
      status: 200,
      html: badFeaturesHtml,
      siteOrigin: SITE_ORIGIN,
    });
    const featureIssues = featuresRes.issues.filter((i) => i.check === "features-list");
    expect(featureIssues.length).toBeGreaterThanOrEqual(2);
  });

  it("handles bare-origin root canonical, TechArticle.about product ref, and preview dual robots tags", () => {
    // 1. Bare-origin canonical (Next.js emits https://www.pinegen.ai without trailing slash on /)
    const homeHtml = buildHtml({
      canonical: "https://www.pinegen.ai",
      lang: "en",
      title: "PineGen AI",
      h1: "PineGen AI",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": "https://www.pinegen.ai/#webpage",
            url: "https://www.pinegen.ai/",
            name: "PineGen AI",
            description: "Desc",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
          },
        ],
      },
    });
    const homeRes = analyzeLivePage({
      url: "https://www.pinegen.ai/",
      status: 200,
      html: homeHtml,
      siteOrigin: SITE_ORIGIN,
    });
    expect(homeRes.issues).toEqual([]);

    // 2. User manual TechArticle.about -> /#softwareapplication resolves without error
    const manualCanonical = "https://www.pinegen.ai/help-center/user-manual";
    const manualHtml = buildHtml({
      canonical: manualCanonical,
      lang: "en",
      title: "PineGen AI | Manual",
      h1: "User Manual",
      pageSchema: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${manualCanonical}#webpage`,
            url: manualCanonical,
            name: "PineGen AI | Manual",
            description: "Docs",
            inLanguage: "en",
            isPartOf: { "@id": "https://www.pinegen.ai/#website" },
            mainEntity: { "@id": `${manualCanonical}#manual` },
          },
          {
            "@type": "TechArticle",
            "@id": `${manualCanonical}#manual`,
            headline: "User Manual",
            description: "Docs",
            about: { "@id": "https://www.pinegen.ai/#softwareapplication" },
            author: { "@id": "https://www.pinegen.ai/#organization" },
            publisher: { "@id": "https://www.pinegen.ai/#organization" },
            inLanguage: "en",
            mainEntityOfPage: { "@id": `${manualCanonical}#webpage` },
          },
        ],
      },
    });
    const manualRes = analyzeLivePage({
      url: manualCanonical,
      status: 200,
      html: manualHtml,
      siteOrigin: SITE_ORIGIN,
    });
    expect(manualRes.issues).toEqual([]);

    // 3. Author page on preview/localhost (host noindex + metadata index,follow -> warn only) vs true noindex -> error
    const authorCanonical = "https://www.pinegen.ai/resources/authors/alex-boardon";
    const authorSchema = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ProfilePage",
          "@id": `${authorCanonical}#webpage`,
          url: authorCanonical,
          name: "Alex Boardon | PineGen AI Resources",
          description: "Writer",
          inLanguage: "en",
          isPartOf: { "@id": "https://www.pinegen.ai/#website" },
          mainEntity: { "@id": `${authorCanonical}#person` },
        },
        {
          "@type": "Person",
          "@id": `${authorCanonical}#person`,
          name: "Alex Boardon",
          url: authorCanonical,
        },
      ],
    };
    const previewAuthorHtml = buildHtml({
      canonical: authorCanonical,
      lang: "en",
      title: "Alex Boardon | PineGen AI Resources",
      h1: "Alex Boardon",
      robots: "noindex, nofollow",
      pageSchema: authorSchema,
    }).replace(
      `<meta name="robots" content="noindex, nofollow" />`,
      `<meta name="robots" content="noindex, nofollow" /><meta name="robots" content="index, follow" />`,
    );
    const previewAuthorRes = analyzeLivePage({
      url: authorCanonical,
      status: 200,
      html: previewAuthorHtml,
      siteOrigin: SITE_ORIGIN,
    });
    expect(previewAuthorRes.issues.filter((i) => i.severity === "error")).toEqual([]);
    expect(previewAuthorRes.issues.some((i) => i.check === "author-indexable-preview")).toBe(true);

    const noindexAuthorHtml = buildHtml({
      canonical: authorCanonical,
      lang: "en",
      title: "Alex Boardon | PineGen AI Resources",
      h1: "Alex Boardon",
      robots: "noindex, follow",
      pageSchema: authorSchema,
    });
    const noindexAuthorRes = analyzeLivePage({
      url: authorCanonical,
      status: 200,
      html: noindexAuthorHtml,
      siteOrigin: SITE_ORIGIN,
    });
    expect(noindexAuthorRes.issues.some((i) => i.check === "author-indexable" && i.severity === "error")).toBe(true);
  });

  it("sends x-vercel-protection-bypass on every request when VERCEL_AUTOMATION_BYPASS_SECRET is set", () => {
    const withSecret = parseArgs(["https://preview.vercel.app/sitemap.xml"], {
      VERCEL_AUTOMATION_BYPASS_SECRET: "  bypass-secret-123  ",
    });
    expect(withSecret.vercelBypassSecret).toBe("bypass-secret-123");
    expect(withSecret.forwardedHost).toBe("www.pinegen.ai");

    const headersWithSecret = buildRequestHeaders({
      forwardedHost: withSecret.forwardedHost,
      vercelBypassSecret: withSecret.vercelBypassSecret,
    });
    expect(headersWithSecret["x-vercel-protection-bypass"]).toBe("bypass-secret-123");
    expect(headersWithSecret["X-Forwarded-Host"]).toBe("www.pinegen.ai");
    expect(headersWithSecret["User-Agent"]).toBe("PineGen-Schema-Check");

    const withoutSecret = parseArgs(["https://www.pinegen.ai/sitemap.xml"], {});
    expect(withoutSecret.vercelBypassSecret).toBeNull();
    const headersWithoutSecret = buildRequestHeaders({
      forwardedHost: withoutSecret.forwardedHost,
      vercelBypassSecret: withoutSecret.vercelBypassSecret,
    });
    expect(headersWithoutSecret["x-vercel-protection-bypass"]).toBeUndefined();
    expect(headersWithoutSecret["X-Forwarded-Host"]).toBeUndefined();
  });
});
