// GENERATED FILE. Do not edit.
// Rebuild it with: npx tsx scripts/schema/extract-attribute-tree.ts
// Source: docs/schema-platform/schema-attributes-tree.html (v8 · 20 Nov 2026, sha256 553990e9af42e8c211d4c46295c948021eefe1f97d0a5a31f46022440120ae46)
import type { AttributeTree } from "@/lib/schema/spec/attributeTreeTypes";

export const ATTRIBUTE_TREE: AttributeTree = {
  "specVersion": "v8 · 20 Nov 2026",
  "sourceSha256": "553990e9af42e8c211d4c46295c948021eefe1f97d0a5a31f46022440120ae46",
  "counts": {
    "nodes": 37,
    "rows": 191,
    "keep": 34,
    "fix": 48,
    "new": 65,
    "drop": 30,
    "skip": 7,
    "decide": 7
  },
  "nodes": [
    {
      "name": "Site-wide nodes",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "root layout · every page · defined once",
      "rowCount": 0
    },
    {
      "name": "Organization",
      "kind": "node",
      "group": "Site-wide nodes",
      "id": "https://www.pinegen.ai/#organization",
      "note": null,
      "rowCount": 10
    },
    {
      "name": "WebSite",
      "kind": "node",
      "group": "Site-wide nodes",
      "id": "https://www.pinegen.ai/#website",
      "note": null,
      "rowCount": 7
    },
    {
      "name": "Shared product node",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "Home, Features, Pricing",
      "rowCount": 0
    },
    {
      "name": "SoftwareApplication",
      "kind": "node",
      "group": "Shared product node",
      "id": "https://www.pinegen.ai/#softwareapplication",
      "note": null,
      "rowCount": 14
    },
    {
      "name": "AggregateOffer",
      "kind": "node",
      "group": "Shared product node",
      "id": "{canonical}#offers",
      "note": "value of offers, on Home and Pricing only",
      "rowCount": 7
    },
    {
      "name": "Offer",
      "kind": "node",
      "group": "Shared product node",
      "id": "one per plan on sale",
      "note": "inside AggregateOffer",
      "rowCount": 7
    },
    {
      "name": "Page shell",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "every public page",
      "rowCount": 0
    },
    {
      "name": "WebPage (or its subtype)",
      "kind": "node",
      "group": "Page shell",
      "id": "{canonical}#webpage",
      "note": null,
      "rowCount": 16
    },
    {
      "name": "BreadcrumbList",
      "kind": "node",
      "group": "Page shell",
      "id": "{canonical}#breadcrumb",
      "note": null,
      "rowCount": 2
    },
    {
      "name": "ListItem",
      "kind": "node",
      "group": "Page shell",
      "id": null,
      "note": "one per level",
      "rowCount": 3
    },
    {
      "name": "Content blocks",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "only when the page shows that content",
      "rowCount": 0
    },
    {
      "name": "FAQPage",
      "kind": "node",
      "group": "Content blocks",
      "id": "{canonical}#faq",
      "note": "only when the page shows an FAQ",
      "rowCount": 9
    },
    {
      "name": "Question",
      "kind": "node",
      "group": "Content blocks",
      "id": null,
      "note": "one per visible FAQ item",
      "rowCount": 4
    },
    {
      "name": "Answer",
      "kind": "node",
      "group": "Content blocks",
      "id": null,
      "note": "value of acceptedAnswer",
      "rowCount": 1
    },
    {
      "name": "Article",
      "kind": "node",
      "group": "Content blocks",
      "id": "{canonical}#article",
      "note": "blog posts and learn-in-depth guides",
      "rowCount": 14
    },
    {
      "name": "TechArticle",
      "kind": "node",
      "group": "Content blocks",
      "id": "{canonical}#manual",
      "note": "user manual pages",
      "rowCount": 11
    },
    {
      "name": "Person",
      "kind": "node",
      "group": "Content blocks",
      "id": "/resources/authors/{author}#person",
      "note": "author pages; referenced from articles",
      "rowCount": 10
    },
    {
      "name": "ItemList",
      "kind": "node",
      "group": "Content blocks",
      "id": "{canonical}#itemlist",
      "note": "resources hub, categories, author pages",
      "rowCount": 3
    },
    {
      "name": "ListItem",
      "kind": "node",
      "group": "Content blocks",
      "id": null,
      "note": "one per listed post",
      "rowCount": 3
    },
    {
      "name": "ItemList",
      "kind": "node",
      "group": "Content blocks",
      "id": "{canonical}#features-list",
      "note": "features pages",
      "rowCount": 5
    },
    {
      "name": "ListItem",
      "kind": "node",
      "group": "Content blocks",
      "id": null,
      "note": "one per feature section",
      "rowCount": 4
    },
    {
      "name": "Page templates and routes",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "11 templates · every route file",
      "rowCount": 0
    },
    {
      "name": "Home",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "16 route files · doc category software",
      "rowCount": 3
    },
    {
      "name": "Features",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "15 route files · doc category software",
      "rowCount": 4
    },
    {
      "name": "Pricing",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "15 route files · doc category software",
      "rowCount": 4
    },
    {
      "name": "FAQ hub",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "15 route files · doc category faq_hub",
      "rowCount": 3
    },
    {
      "name": "Contact",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "15 route files · doc category webpage",
      "rowCount": 3
    },
    {
      "name": "About",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "1 route file · doc category about",
      "rowCount": 2
    },
    {
      "name": "User manual",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "12 route files · doc category webpage (new)",
      "rowCount": 3
    },
    {
      "name": "Info page",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "6 route files · doc category webpage",
      "rowCount": 4
    },
    {
      "name": "Collection",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "2 route files · doc category collection",
      "rowCount": 3
    },
    {
      "name": "Article",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "2 route files · doc category article",
      "rowCount": 5
    },
    {
      "name": "Author",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "1 route file · doc category profile",
      "rowCount": 4
    },
    {
      "name": "No page schema",
      "kind": "node",
      "group": "Page templates and routes",
      "id": null,
      "note": "34 route files",
      "rowCount": 0
    },
    {
      "name": "Removed or not planned",
      "kind": "group",
      "group": null,
      "id": null,
      "note": "not generated",
      "rowCount": 0
    },
    {
      "name": "Removed or not planned",
      "kind": "node",
      "group": "Removed or not planned",
      "id": null,
      "note": null,
      "rowCount": 23
    }
  ],
  "rows": [
    {
      "row": 1,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "@id",
      "status": "keep",
      "kind": "property",
      "value": "https://www.pinegen.ai/#organization",
      "source": "lib/schema/ids.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 2,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "PineGen AI",
      "source": "brand constant SCHEMA_BRAND_NAME in lib/schema/ids.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 3,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "url",
      "status": "keep",
      "kind": "property",
      "value": "https://www.pinegen.ai/",
      "source": "MAIN_DOMAIN in app/utils/config.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 4,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "logo",
      "status": "fix",
      "kind": "property",
      "value": "ImageObject /logo-icon.png (1014×1014 px, well above Google's 112 px minimum) with width and height",
      "source": "today favicon.png, a 2000×2000 favicon. nisal switches the file but leaves out the size",
      "issues": [
        "S15"
      ],
      "decisions": [
        "D7"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 5,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "description",
      "status": "new",
      "kind": "property",
      "value": "one sentence about the company",
      "source": "new constant next to the brand name",
      "issues": [
        "S15"
      ],
      "decisions": [
        "D7"
      ]
    },
    {
      "row": 6,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "email",
      "status": "new",
      "kind": "property",
      "value": "info@pinegen.ai, the address shown in the footer",
      "source": "the footer link in app/components/Footer.tsx; one shared constant",
      "issues": [
        "S15"
      ],
      "decisions": [
        "D7"
      ],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 7,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "sameAs",
      "status": "fix",
      "kind": "property",
      "value": "official profiles, the same list the footer links: YouTube, X, Instagram, Facebook, TikTok, Telegram and PineGen's own LinkedIn showcase page. The footer also links a Discord invite; leave it out unless the team wants it, because it is an invite, not a profile",
      "source": "app/components/Footer.tsx. Today buildRootAeoGraph uses the parent company's LinkedIn (lk.linkedin.com/company/rangatechnologies), and four links can be replaced by NEXT_PUBLIC_LINKEDIN_URL, NEXT_PUBLIC_YOUTUBE_URL, NEXT_PUBLIC_INSTAGRAM_URL and NEXT_PUBLIC_TELEGRAM_URL; nisal uses linkedin.com/showcase/pinegen-ai",
      "issues": [
        "S15"
      ],
      "decisions": [
        "D7"
      ],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 8,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "contactPoint",
      "status": "keep",
      "kind": "property",
      "value": "ContactPoint: contactType customer support, url /help-center/contact-us, plus email and availableLanguage",
      "source": "app/lib/schema/aeo.ts",
      "issues": [],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 9,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "parentOrganization",
      "status": "new",
      "kind": "property",
      "value": "Organization \"Ranga Technologies (Pvt) Ltd\" with its LinkedIn page. The footer already says \"Product of Ranga Technologies\", so this is visible",
      "source": "new constant",
      "issues": [
        "S15"
      ],
      "decisions": [
        "D7"
      ],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 10,
      "node": "Organization",
      "group": "Site-wide nodes",
      "property": "inLanguage",
      "status": "drop",
      "kind": "property",
      "value": "remove: not a valid Organization property",
      "source": "buildRootAeoGraph",
      "issues": [
        "S15"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 11,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "@id",
      "status": "keep",
      "kind": "property",
      "value": "https://www.pinegen.ai/#website",
      "source": "lib/schema/ids.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 12,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "PineGen AI",
      "source": "brand constant",
      "issues": [],
      "decisions": []
    },
    {
      "row": 13,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "alternateName",
      "status": "decide",
      "kind": "property",
      "value": "PineGen, only if the team wants a short site name in results",
      "source": "brand constant",
      "issues": [],
      "decisions": [
        "D7"
      ],
      "resolution": {
        "decision": "D7",
        "effect": "off",
        "note": "WebSite alternateName stays off; WEBSITE_ALTERNATE_NAME_ENABLED in lib/schema/config/brand.ts turns it on later."
      }
    },
    {
      "row": 14,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "url",
      "status": "keep",
      "kind": "property",
      "value": "https://www.pinegen.ai/",
      "source": "MAIN_DOMAIN",
      "issues": [],
      "decisions": []
    },
    {
      "row": 15,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "publisher",
      "status": "keep",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 16,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "inLanguage",
      "status": "keep",
      "kind": "property",
      "value": "en for the site; each page states its own language",
      "source": "constant",
      "issues": [],
      "decisions": []
    },
    {
      "row": 17,
      "node": "WebSite",
      "group": "Site-wide nodes",
      "property": "potentialAction",
      "status": "drop",
      "kind": "property",
      "value": "remove the SearchAction (target /resources?query={search_term_string} and query-input): /resources ignores ?query=, and Google retired the sitelinks search box in November 2024",
      "source": "buildRootAeoGraph, buildFaqAeoGraph.ts, lib/seo/schema.ts",
      "issues": [
        "S14"
      ],
      "decisions": [
        "D4"
      ],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 18,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "@id",
      "status": "fix",
      "kind": "property",
      "value": "https://www.pinegen.ai/#softwareapplication wherever it is printed. The two branches use different ids, so pick one before merging",
      "source": "new helper in lib/schema/ids.ts",
      "issues": [
        "S16",
        "N1"
      ],
      "decisions": [
        "D2"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 19,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "PineGen AI",
      "source": "brand constant",
      "issues": [],
      "decisions": []
    },
    {
      "row": 20,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "url",
      "status": "fix",
      "kind": "property",
      "value": "https://www.pinegen.ai/ on every page: it identifies the product, not the page",
      "source": "MAIN_DOMAIN",
      "issues": [
        "S16",
        "R4"
      ],
      "decisions": []
    },
    {
      "row": 21,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "applicationCategory",
      "status": "keep",
      "kind": "property",
      "value": "FinanceApplication",
      "source": "constant (HeroShell's DeveloperApplication goes away)",
      "issues": [
        "S26"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 22,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "applicationSubCategory",
      "status": "new",
      "kind": "property",
      "value": "Pine Script code generator for TradingView",
      "source": "constant",
      "issues": [],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 23,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "operatingSystem",
      "status": "keep",
      "kind": "property",
      "value": "Web",
      "source": "constant",
      "issues": [],
      "decisions": []
    },
    {
      "row": 24,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "inLanguage",
      "status": "drop",
      "kind": "property",
      "value": "remove the en the root copy prints: one product node is shared by pages in many languages, and each page states its language on its WebPage",
      "source": "buildRootAeoGraph",
      "issues": [
        "S16"
      ],
      "decisions": []
    },
    {
      "row": 25,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "description",
      "status": "new",
      "kind": "property",
      "value": "one-line product description, the same text on every page",
      "source": "one constant (nisal has two different texts)",
      "issues": [
        "S16",
        "N3"
      ],
      "decisions": [],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 26,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "featureList",
      "status": "new",
      "kind": "property",
      "value": "the feature section names shown on /features (10 today), in page order. Option: leave out “User-friendly and ease to use”, which describes a quality rather than a feature; the ItemList still lists all 10 sections",
      "source": "features CMS (lib/cms/load-features.ts), never a hand-typed list",
      "issues": [
        "S16",
        "N2"
      ],
      "decisions": [
        "D10"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 27,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "screenshot",
      "status": "new",
      "kind": "property",
      "value": "one ImageObject of the product screen",
      "source": "one existing product image, for example /images/key-features/InstantCodeGeneration.webp. nisal uses two different files: that one on home and a CMS upload on /features",
      "issues": [
        "S16",
        "N3"
      ],
      "decisions": [],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 28,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "image",
      "status": "new",
      "kind": "property",
      "value": "the site's share image, the same URL as og:image: /og.png?v=20250330 (1200×630)",
      "source": "ogImageAbsoluteUrl() in app/lib/ogImage.ts",
      "issues": [],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 29,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "creator",
      "status": "keep",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 29,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "publisher",
      "status": "keep",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 30,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "offers",
      "status": "fix",
      "kind": "property",
      "value": "AggregateOffer in the page's currency, below. Only on Home and Pricing, the pages with price cards; Features prints the node without offers",
      "source": "the offer builder in Prices by country",
      "issues": [
        "S5",
        "N4",
        "N16"
      ],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 31,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "aggregateRating",
      "status": "skip",
      "kind": "property",
      "value": "leave out: there are no genuine ratings. Google needs one of them for a software rich result, so none is expected",
      "source": "none",
      "issues": [
        "S16"
      ],
      "decisions": []
    },
    {
      "row": 31,
      "node": "SoftwareApplication",
      "group": "Shared product node",
      "property": "review",
      "status": "skip",
      "kind": "property",
      "value": "leave out: there are no genuine ratings. Google needs one of them for a software rich result, so none is expected",
      "source": "none",
      "issues": [
        "S16"
      ],
      "decisions": []
    },
    {
      "row": 32,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "@id",
      "status": "new",
      "kind": "property",
      "value": "{canonical}#offers, for example /uk/pricing#offers",
      "source": "the page's canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 33,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "priceCurrency",
      "status": "fix",
      "kind": "property",
      "value": "the page's currency, the same as every Offer inside it. Today USD everywhere",
      "source": "currencyContext.currency, or USD when the page has none",
      "issues": [
        "N16"
      ],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 34,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "lowPrice",
      "status": "fix",
      "kind": "property",
      "value": "0 (Basic)",
      "source": "the lowest Offer price",
      "issues": [
        "S5"
      ],
      "decisions": []
    },
    {
      "row": 35,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "highPrice",
      "status": "fix",
      "kind": "property",
      "value": "the highest monthly price on the cards, in that currency. Today 999, which counts Enterprise",
      "source": "the highest Offer price",
      "issues": [
        "S5",
        "N17"
      ],
      "decisions": []
    },
    {
      "row": 36,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "offerCount",
      "status": "fix",
      "kind": "property",
      "value": "the number of plans on sale: 3. Today 4",
      "source": "count of offers",
      "issues": [
        "S5",
        "N17"
      ],
      "decisions": []
    },
    {
      "row": 37,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "description",
      "status": "new",
      "kind": "property",
      "value": "the page's own currency note, word for word, where the page shows one: \"Prices shown in GBP. Billed in USD\" (Arabic on /ar)",
      "source": "currencyContext.disclaimer",
      "issues": [],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 38,
      "node": "AggregateOffer",
      "group": "Shared product node",
      "property": "offers",
      "status": "new",
      "kind": "property",
      "value": "one Offer per plan on sale",
      "source": "getAvailablePricingPlansDetails() in app/lib/centralizedPricingPlans.ts",
      "issues": [
        "S5",
        "N17"
      ],
      "decisions": []
    },
    {
      "row": 39,
      "node": "Offer",
      "group": "Shared product node",
      "property": "name",
      "status": "new",
      "kind": "property",
      "value": "the card title: Basic, Pro, Business",
      "source": "pricing CMS displayName, else Pricing.plans.{id}.name in messages (lib/cms/pricing-card-cms-props.ts). On /ar the home CMS planOverrides come first (HomeLandingWithCms.tsx)",
      "issues": [
        "S5"
      ],
      "decisions": [],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 40,
      "node": "Offer",
      "group": "Shared product node",
      "property": "price",
      "status": "new",
      "kind": "property",
      "value": "the number on the card, as plain text with a . decimal: the monthly USD price × the page's rate, rounded by convertPrice; 0 for Basic. For example 39 on /pricing, 30 on /uk/pricing, 1965 on /tr/pricing",
      "source": "PricingService.getPricing() + the page's currencyContext + convertPrice (lib/currency.ts); never typed in a builder",
      "issues": [
        "S5",
        "N16"
      ],
      "decisions": [
        "D6"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 41,
      "node": "Offer",
      "group": "Shared product node",
      "property": "priceCurrency",
      "status": "new",
      "kind": "property",
      "value": "ISO 4217 code of the page's region: USD on / and /us pages, GBP on /uk pages, AED on /ae and /ar. Never the symbol (£, CA$)",
      "source": "regions[region].currency in config/regions.ts, through currencyContext",
      "issues": [
        "N16"
      ],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 42,
      "node": "Offer",
      "group": "Shared product node",
      "property": "priceSpecification",
      "status": "new",
      "kind": "property",
      "value": "UnitPriceSpecification with the same price and priceCurrency, billingDuration P1M and unitCode MON; a second one with the yearly total, billingDuration P1Y and unitCode ANN (D14: yes). None on Basic. Not unitText: \"MONTH\". When the prices move to the server (N19), put the yearly figures in the HTML too, for example by rendering both views and switching them with CSS, so a crawler that doesn't click can read what this says",
      "source": "the same numbers as price",
      "issues": [
        "S5"
      ],
      "decisions": [
        "D14"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 43,
      "node": "Offer",
      "group": "Shared product node",
      "property": "url",
      "status": "new",
      "kind": "property",
      "value": "the pricing page of the same region: /uk/pricing on /uk and /uk/pricing; /ar itself, because it has no pricing page",
      "source": "getRegionPath(region, \"/pricing\") in config/regions.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 44,
      "node": "Offer",
      "group": "Shared product node",
      "property": "description",
      "status": "fix",
      "kind": "property",
      "value": "leave out the generic \"Plans start with a free entry option.\" that every pricing page prints today. If wanted, use the card's own text: pricing CMS descriptionLabel, else Pricing.plans.{id}.description",
      "source": "PricingWithCms.tsx → buildSoftwareApplicationAeoGraph",
      "issues": [
        "N18"
      ],
      "decisions": []
    },
    {
      "row": 45,
      "node": "Offer",
      "group": "Shared product node",
      "property": "eligibleRegion",
      "status": "skip",
      "kind": "property",
      "value": "leave out: every country buys the same USD plan; a regional page only shows a converted estimate",
      "source": "none",
      "issues": [],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 45,
      "node": "Offer",
      "group": "Shared product node",
      "property": "areaServed",
      "status": "skip",
      "kind": "property",
      "value": "leave out: every country buys the same USD plan; a regional page only shows a converted estimate",
      "source": "none",
      "issues": [],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 46,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "@type",
      "status": "fix",
      "kind": "property",
      "value": "WebPage, or by template: AboutPage, ContactPage, CollectionPage, FAQPage, ProfilePage",
      "source": "page template",
      "issues": [
        "S18",
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 47,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "@id",
      "status": "fix",
      "kind": "property",
      "value": "{canonical}#webpage",
      "source": "canonical URL",
      "issues": [
        "R1"
      ],
      "decisions": [],
      "branch": {
        "state": "bad",
        "note": "broken on fix/schema-issues"
      }
    },
    {
      "row": 48,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "url",
      "status": "fix",
      "kind": "property",
      "value": "exactly the canonical URL, region prefix kept",
      "source": "generateMetadata → alternates.canonical",
      "issues": [
        "S2",
        "R1"
      ],
      "decisions": [],
      "branch": {
        "state": "bad",
        "note": "broken on fix/schema-issues"
      }
    },
    {
      "row": 49,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "the page's meta title",
      "source": "route SEO (lib/cms/route-metadata.ts) or the page CMS",
      "issues": [],
      "decisions": []
    },
    {
      "row": 50,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "description",
      "status": "keep",
      "kind": "property",
      "value": "the page's meta description",
      "source": "same source as the meta tag",
      "issues": [],
      "decisions": []
    },
    {
      "row": 51,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "inLanguage",
      "status": "fix",
      "kind": "property",
      "value": "the language of the content this page actually renders. It usually follows the region, but not always: the /fr manual is French while the /tr and /sa manuals are English (see the language map)",
      "source": "new contentLanguage(page): the locale of the CMS row the page really got. The page loaders (lib/cms/load-*.ts) fall back to English and drop the row's locale today, so they must return it (N23)",
      "issues": [
        "S3",
        "E1",
        "N23"
      ],
      "decisions": [
        "D5"
      ]
    },
    {
      "row": 52,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "isPartOf",
      "status": "keep",
      "kind": "property",
      "value": "→ #website",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 53,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "breadcrumb",
      "status": "new",
      "kind": "property",
      "value": "→ {canonical}#breadcrumb, every page except home",
      "source": "page template",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 54,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "primaryImageOfPage",
      "status": "new",
      "kind": "property",
      "value": "ImageObject with the url, width and height of the page's og:image (1200×630 for /og.png). Live on 18 Nov, 161 of the 216 live pages have no og:image: every features, pricing and post page, /resources and its 4 categories, About, earn credit, support, partner program, terms, the global contact page and 2 manuals. Add the meta tag first. FAQ pages print the favicon here today",
      "source": "app/lib/ogImage.ts / openGraph.images",
      "issues": [
        "S23",
        "E4",
        "18 Nov"
      ],
      "decisions": []
    },
    {
      "row": 55,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "about",
      "status": "fix",
      "kind": "property",
      "value": "→ #organization on Home and About only",
      "source": "page template",
      "issues": [
        "R2"
      ],
      "decisions": []
    },
    {
      "row": 56,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "mainEntity",
      "status": "fix",
      "kind": "property",
      "value": "the page's main thing: product, article, person, list, questions or the organization",
      "source": "page template",
      "issues": [],
      "decisions": []
    },
    {
      "row": 57,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "hasPart",
      "status": "keep",
      "kind": "property",
      "value": "→ {canonical}#faq when the page shows an FAQ section",
      "source": "page template",
      "issues": [],
      "decisions": []
    },
    {
      "row": 58,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "dateModified",
      "status": "new",
      "kind": "property",
      "value": "only where the page has a real update date: articles (Strapi updatedAt), legal pages (the \"Last updated\" date) and CMS pages once their loader returns the row's updatedAt. Never the build or request time",
      "source": "legal: lastUpdated from getLegalPolicyCms() in lib/cms/load-legal-policy.ts, an ISO date such as 2026-02-20; CMS rows: updatedAt, which the loaders drop today (N23)",
      "issues": [
        "N23"
      ],
      "decisions": []
    },
    {
      "row": 59,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "dateCreated",
      "status": "new",
      "kind": "property",
      "value": "author pages only (ProfilePage): when the author record was created. Google's profile page markup recommends it with dateModified",
      "source": "the Strapi author record's createdAt; normalizeStrapiAuthor must keep it",
      "issues": [
        "N24"
      ],
      "decisions": [
        "D15"
      ]
    },
    {
      "row": 60,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "publisher",
      "status": "drop",
      "kind": "property",
      "value": "leave out on page nodes: the WebSite already names the publisher. Printed today on FAQ hubs and on every page with an FAQ section (65 live pages)",
      "source": "buildFaqAeoGraph.ts, buildInlineFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 61,
      "node": "WebPage (or its subtype)",
      "group": "Page shell",
      "property": "mainEntityOfPage",
      "status": "drop",
      "kind": "property",
      "value": "leave out on page nodes: a page is not the main entity of itself. Printed today by the old builders on /about-us and the /resources pages",
      "source": "lib/seo/schema.ts",
      "issues": [
        "S17"
      ],
      "decisions": []
    },
    {
      "row": 62,
      "node": "BreadcrumbList",
      "group": "Page shell",
      "property": "@id",
      "status": "keep",
      "kind": "property",
      "value": "{canonical}#breadcrumb",
      "source": "canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 63,
      "node": "BreadcrumbList",
      "group": "Page shell",
      "property": "itemListElement",
      "status": "new",
      "kind": "property",
      "value": "one ListItem per level; the last item is this page",
      "source": "the page's trail",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 64,
      "node": "ListItem",
      "group": "Page shell",
      "property": "position",
      "status": "keep",
      "kind": "property",
      "value": "1, 2, 3 …",
      "source": "order of the trail",
      "issues": [],
      "decisions": []
    },
    {
      "row": 65,
      "node": "ListItem",
      "group": "Page shell",
      "property": "name",
      "status": "fix",
      "kind": "property",
      "value": "the visible label: category display name (\"PineGen AI Blogs\", not \"pinegen-ai-blogs\" as live today), post H1. Not the slug, not the SEO title. On translated pages the labels are in the page's language, for example Accueil on /fr, Ana Sayfa on /tr and الرئيسية on /ar and /sa. Live on 18 Nov the slug is the label on all 117 posts",
      "source": "category titles in app/lib/resourceSections.ts; post H1 = Strapi title; other pages: their own title; “Home” and section names from messages/{locale}.json",
      "issues": [
        "S22",
        "18 Nov"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 66,
      "node": "ListItem",
      "group": "Page shell",
      "property": "item",
      "status": "fix",
      "kind": "property",
      "value": "absolute canonical URL of that level. Regional trails start at the regional home, for example /uk",
      "source": "canonical URLs",
      "issues": [
        "S2",
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 67,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "@id",
      "status": "fix",
      "kind": "property",
      "value": "{canonical}#faq, or the #webpage node on FAQ hub pages",
      "source": "canonical URL",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 68,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "isPartOf",
      "status": "fix",
      "kind": "property",
      "value": "→ {canonical}#webpage",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 69,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "inLanguage",
      "status": "fix",
      "kind": "property",
      "value": "same as the page",
      "source": "region → language map",
      "issues": [
        "S3"
      ],
      "decisions": []
    },
    {
      "row": 70,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "mainEntity",
      "status": "fix",
      "kind": "property",
      "value": "a Question for each FAQ item in the server HTML at load, and no others. Live on 18 Nov the 15 FAQ pages mark up 403 questions and only 173 are in the HTML (global 42 and 19, /uk 16 and 5)",
      "source": "the list the FAQ component renders",
      "issues": [
        "S1",
        "S13",
        "18 Nov"
      ],
      "decisions": []
    },
    {
      "row": 71,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "owner rule",
      "status": "decide",
      "kind": "rule",
      "value": "only the URL that owns this FAQ set prints it; copies on other URLs print no FAQPage",
      "source": "FAQ owner list",
      "issues": [
        "S12"
      ],
      "decisions": [
        "D3"
      ],
      "resolution": {
        "decision": "D3",
        "effect": "print-when-owned",
        "note": "An FAQPage is printed only on the URL that owns the FAQ set; a regional page that repeats the same English FAQ prints none."
      }
    },
    {
      "row": 72,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "category ItemLists",
      "status": "drop",
      "kind": "rule",
      "value": "remove the ItemList per FAQ category and its position",
      "source": "lib/faq/buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 73,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "url",
      "status": "drop",
      "kind": "property",
      "value": "leave out on an FAQ section: the WebPage already has them. Today the section repeats the page URL and names itself \"… FAQs\". On FAQ hubs the page node itself is the FAQPage and follows the WebPage rows",
      "source": "buildInlineFaqAeoGraph.ts, buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 73,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "name",
      "status": "drop",
      "kind": "property",
      "value": "leave out on an FAQ section: the WebPage already has them. Today the section repeats the page URL and names itself \"… FAQs\". On FAQ hubs the page node itself is the FAQPage and follows the WebPage rows",
      "source": "buildInlineFaqAeoGraph.ts, buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 74,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "about",
      "status": "drop",
      "kind": "property",
      "value": "leave out: today a Thing named \"PineGen AI FAQ\" on FAQ sections and #organization on hubs",
      "source": "buildInlineFaqAeoGraph.ts, buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 75,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "description",
      "status": "fix",
      "kind": "property",
      "value": "FAQ hubs only. They move to the hub's single page node: description = the meta description, dateModified only from a real update date (N23), no publisher",
      "source": "lib/faq/buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 75,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "publisher",
      "status": "fix",
      "kind": "property",
      "value": "FAQ hubs only. They move to the hub's single page node: description = the meta description, dateModified only from a real update date (N23), no publisher",
      "source": "lib/faq/buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 75,
      "node": "FAQPage",
      "group": "Content blocks",
      "property": "dateModified",
      "status": "fix",
      "kind": "property",
      "value": "FAQ hubs only. They move to the hub's single page node: description = the meta description, dateModified only from a real update date (N23), no publisher",
      "source": "lib/faq/buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 76,
      "node": "Question",
      "group": "Content blocks",
      "property": "@id",
      "status": "fix",
      "kind": "property",
      "value": "{canonical}#faq-{question id}: the canonical URL plus the CMS question's own id (or a slug of the question), not its position, so the id stays the same when FAQs are reordered",
      "source": "today questionId() in buildInlineFaqAeoGraph.ts and questionEntityId() in buildFaqAeoGraph.ts; on regional hubs the base URL is the redirecting /xx/faq (S2)",
      "issues": [
        "S2"
      ],
      "decisions": []
    },
    {
      "row": 77,
      "node": "Question",
      "group": "Content blocks",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "the question exactly as shown",
      "source": "the FAQ list the component renders",
      "issues": [],
      "decisions": []
    },
    {
      "row": 78,
      "node": "Question",
      "group": "Content blocks",
      "property": "acceptedAnswer",
      "status": "keep",
      "kind": "property",
      "value": "→ Answer",
      "source": "same item",
      "issues": [],
      "decisions": []
    },
    {
      "row": 79,
      "node": "Question",
      "group": "Content blocks",
      "property": "subjectOf",
      "status": "drop",
      "kind": "property",
      "value": "remove: wrong value type",
      "source": "lib/faq/buildFaqAeoGraph.ts",
      "issues": [
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 80,
      "node": "Answer",
      "group": "Content blocks",
      "property": "text",
      "status": "fix",
      "kind": "property",
      "value": "plain text: HTML and Markdown removed",
      "source": "one shared plain-text helper. Today each FAQ builder (buildFaqAeoGraph.ts, buildInlineFaqAeoGraph.ts) has a private stripHtml that removes HTML only, so bold stays. Live on 18 Nov, 27 answers keep Markdown: 22 on posts, 4 of the 5 on pine-script-ai-fundamentals and 1 on the global FAQ page",
      "issues": [
        "S25",
        "S20",
        "18 Nov"
      ],
      "decisions": []
    },
    {
      "row": 81,
      "node": "Article",
      "group": "Content blocks",
      "property": "@type",
      "status": "fix",
      "kind": "property",
      "value": "BlogPosting on /resources posts, Article on /learn-in-depth",
      "source": "page template",
      "issues": [
        "S17"
      ],
      "decisions": []
    },
    {
      "row": 82,
      "node": "Article",
      "group": "Content blocks",
      "property": "@id",
      "status": "keep",
      "kind": "property",
      "value": "{canonical}#article",
      "source": "canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 83,
      "node": "Article",
      "group": "Content blocks",
      "property": "url",
      "status": "keep",
      "kind": "property",
      "value": "the post's or guide's canonical URL",
      "source": "canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 84,
      "node": "Article",
      "group": "Content blocks",
      "property": "headline",
      "status": "fix",
      "kind": "property",
      "value": "the visible H1: Strapi title. Live on 18 Nov it differs from the H1 on 91 of the 119 live articles (117 posts, 2 guides)",
      "source": "today Strapi metatitle, else title",
      "issues": [
        "S7",
        "N15",
        "18 Nov"
      ],
      "decisions": []
    },
    {
      "row": 85,
      "node": "Article",
      "group": "Content blocks",
      "property": "description",
      "status": "fix",
      "kind": "property",
      "value": "Strapi metadescription as trimmed plain text, never body HTML (live values carry stray spaces and line breaks)",
      "source": "Strapi post",
      "issues": [
        "S7",
        "N15"
      ],
      "decisions": []
    },
    {
      "row": 86,
      "node": "Article",
      "group": "Content blocks",
      "property": "image",
      "status": "fix",
      "kind": "property",
      "value": "absolute cover image URL; live, no post has one. Strapi paths get the Strapi base URL; a bad value is dropped and logged, and the page never errors. og:image uses the same file",
      "source": "Strapi media desktopView, else phoneView, else image1 (extractImagePath, copied in [slug]/page.tsx and [postSlug]/page.tsx)",
      "issues": [
        "S8",
        "N15"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 87,
      "node": "Article",
      "group": "Content blocks",
      "property": "datePublished",
      "status": "fix",
      "kind": "property",
      "value": "Strapi publishedAt, else createdAt; never the current time. The visible \"Publish Date\" uses the same field (D16)",
      "source": "today posts use createdAt first in 12 places and sort by it in 8 Strapi queries; guides already use publishedAt",
      "issues": [
        "S7",
        "N25"
      ],
      "decisions": [
        "D16"
      ]
    },
    {
      "row": 88,
      "node": "Article",
      "group": "Content blocks",
      "property": "dateModified",
      "status": "keep",
      "kind": "property",
      "value": "Strapi updatedAt",
      "source": "Strapi post",
      "issues": [],
      "decisions": []
    },
    {
      "row": 89,
      "node": "Article",
      "group": "Content blocks",
      "property": "author",
      "status": "fix",
      "kind": "property",
      "value": "Person with @id, name and url of the author page. No author → #organization. Decide by the author record, not by words in the name as nisal does",
      "source": "Strapi authors via app/resources/authors/lib/authors.ts",
      "issues": [
        "S21",
        "N5"
      ],
      "decisions": [
        "D8"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 90,
      "node": "Article",
      "group": "Content blocks",
      "property": "publisher",
      "status": "keep",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [
        "S20"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 91,
      "node": "Article",
      "group": "Content blocks",
      "property": "mainEntityOfPage",
      "status": "keep",
      "kind": "property",
      "value": "→ {canonical}#webpage",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 92,
      "node": "Article",
      "group": "Content blocks",
      "property": "isPartOf",
      "status": "fix",
      "kind": "property",
      "value": "blog post → its category page #webpage; guide → #website",
      "source": "page template",
      "issues": [
        "R3"
      ],
      "decisions": []
    },
    {
      "row": 93,
      "node": "Article",
      "group": "Content blocks",
      "property": "articleSection",
      "status": "new",
      "kind": "property",
      "value": "category display name",
      "source": "app/lib/resourceSections.ts",
      "issues": [],
      "decisions": []
    },
    {
      "row": 94,
      "node": "Article",
      "group": "Content blocks",
      "property": "inLanguage",
      "status": "keep",
      "kind": "property",
      "value": "en",
      "source": "region → language map",
      "issues": [],
      "decisions": []
    },
    {
      "row": 95,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "@id",
      "status": "new",
      "kind": "property",
      "value": "{canonical}#manual",
      "source": "canonical URL",
      "issues": [
        "N10"
      ],
      "decisions": []
    },
    {
      "row": 96,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "headline",
      "status": "new",
      "kind": "property",
      "value": "the visible H1: \"User Manual\", or \"Manuel PineGen AI\" on /fr",
      "source": "manual CMS h1, else \"User Manual\" (ManualPageContent.tsx, data from lib/cms/load-manual.ts)",
      "issues": [
        "N10"
      ],
      "decisions": []
    },
    {
      "row": 97,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "description",
      "status": "new",
      "kind": "property",
      "value": "the page's meta description",
      "source": "route SEO",
      "issues": [],
      "decisions": []
    },
    {
      "row": 98,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "about",
      "status": "new",
      "kind": "property",
      "value": "→ #softwareapplication",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 99,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "author",
      "status": "new",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 99,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "publisher",
      "status": "new",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 100,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "dateModified",
      "status": "new",
      "kind": "property",
      "value": "the manual's last update",
      "source": "the manual CMS row's updatedAt; getManualCms drops it today, so the loader must return it (N23). The bundled data/cms-manual.json also has updatedAt per locale",
      "issues": [
        "N23"
      ],
      "decisions": []
    },
    {
      "row": 101,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "datePublished",
      "status": "new",
      "kind": "property",
      "value": "the manual's first publish date, with the same rule as posts: publishedAt, else createdAt, never the current time",
      "source": "the manual CMS row; the loader must return its dates (N23)",
      "issues": [
        "N23"
      ],
      "decisions": [
        "D16"
      ]
    },
    {
      "row": 102,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "image",
      "status": "new",
      "kind": "property",
      "value": "one screenshot the manual shows, as an absolute URL, or the page's og:image once it has one. Google recommends an image for every article",
      "source": "manual CMS images; og:image (E4)",
      "issues": [
        "E4"
      ],
      "decisions": []
    },
    {
      "row": 103,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "inLanguage",
      "status": "new",
      "kind": "property",
      "value": "the manual's real language: English, or French on /fr",
      "source": "content language",
      "issues": [
        "N10"
      ],
      "decisions": [
        "D5"
      ]
    },
    {
      "row": 104,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "mainEntityOfPage",
      "status": "new",
      "kind": "property",
      "value": "→ {canonical}#webpage",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 105,
      "node": "TechArticle",
      "group": "Content blocks",
      "property": "hasPart per section",
      "status": "skip",
      "kind": "rule",
      "value": "leave out: sections stay plain headings",
      "source": "none",
      "issues": [],
      "decisions": []
    },
    {
      "row": 106,
      "node": "Person",
      "group": "Content blocks",
      "property": "@id",
      "status": "keep",
      "kind": "property",
      "value": "{author page}#person",
      "source": "author slug",
      "issues": [],
      "decisions": []
    },
    {
      "row": 107,
      "node": "Person",
      "group": "Content blocks",
      "property": "name",
      "status": "keep",
      "kind": "property",
      "value": "author name",
      "source": "Strapi author",
      "issues": [],
      "decisions": []
    },
    {
      "row": 108,
      "node": "Person",
      "group": "Content blocks",
      "property": "url",
      "status": "keep",
      "kind": "property",
      "value": "author page URL",
      "source": "canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 109,
      "node": "Person",
      "group": "Content blocks",
      "property": "description",
      "status": "keep",
      "kind": "property",
      "value": "author bio",
      "source": "Strapi bio",
      "issues": [],
      "decisions": []
    },
    {
      "row": 110,
      "node": "Person",
      "group": "Content blocks",
      "property": "image",
      "status": "new",
      "kind": "property",
      "value": "author photo",
      "source": "new Strapi field, then kept by normalizeStrapiAuthor and passed on by buildAuthorPageJsonLd in authors.ts",
      "issues": [
        "S21"
      ],
      "decisions": [
        "D8"
      ]
    },
    {
      "row": 111,
      "node": "Person",
      "group": "Content blocks",
      "property": "sameAs",
      "status": "new",
      "kind": "property",
      "value": "the author's own profiles",
      "source": "new Strapi field, then kept by normalizeStrapiAuthor and passed on by buildAuthorPageJsonLd in authors.ts",
      "issues": [
        "S21"
      ],
      "decisions": [
        "D8"
      ]
    },
    {
      "row": 112,
      "node": "Person",
      "group": "Content blocks",
      "property": "jobTitle",
      "status": "new",
      "kind": "property",
      "value": "role",
      "source": "new Strapi field, then kept by normalizeStrapiAuthor and passed on by buildAuthorPageJsonLd in authors.ts",
      "issues": [
        "S21"
      ],
      "decisions": [
        "D8"
      ]
    },
    {
      "row": 113,
      "node": "Person",
      "group": "Content blocks",
      "property": "worksFor",
      "status": "keep",
      "kind": "property",
      "value": "→ #organization",
      "source": "fixed link",
      "issues": [],
      "decisions": []
    },
    {
      "row": 114,
      "node": "Person",
      "group": "Content blocks",
      "property": "fallback Person",
      "status": "drop",
      "kind": "rule",
      "value": "remove the Person named PineGen AI used when a post has no author",
      "source": "authors.ts",
      "issues": [
        "S21"
      ],
      "decisions": []
    },
    {
      "row": 115,
      "node": "Person",
      "group": "Content blocks",
      "property": "company accounts",
      "status": "fix",
      "kind": "rule",
      "value": "an author record that is a company, such as “Ranga Technologies”, becomes an Organization, not a Person. Live on 18 Nov it is the author Person on 89 of the 119 articles, and AuthorNames.tsx links its author page on every post (N29)",
      "source": "the Person-or-Organization field from D8",
      "issues": [
        "S21",
        "N31",
        "18 Nov"
      ],
      "decisions": [
        "D8"
      ]
    },
    {
      "row": 116,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "@id",
      "status": "new",
      "kind": "property",
      "value": "{canonical}#itemlist",
      "source": "canonical URL",
      "issues": [],
      "decisions": []
    },
    {
      "row": 117,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "itemListElement",
      "status": "new",
      "kind": "property",
      "value": "a ListItem for each post in the server HTML",
      "source": "posts the page renders (app/lib/resourcePosts.ts)",
      "issues": [
        "S27",
        "E3"
      ],
      "decisions": []
    },
    {
      "row": 118,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "numberOfItems",
      "status": "new",
      "kind": "property",
      "value": "count of listed posts",
      "source": "same list",
      "issues": [],
      "decisions": []
    },
    {
      "row": 119,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "position",
      "status": "new",
      "kind": "property",
      "value": "1, 2, 3 … in page order",
      "source": "rendered list",
      "issues": [],
      "decisions": []
    },
    {
      "row": 120,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "url",
      "status": "new",
      "kind": "property",
      "value": "the post's canonical URL",
      "source": "post data",
      "issues": [],
      "decisions": []
    },
    {
      "row": 121,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "name",
      "status": "new",
      "kind": "property",
      "value": "the post title as shown",
      "source": "post data",
      "issues": [],
      "decisions": []
    },
    {
      "row": 122,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "@id",
      "status": "new",
      "kind": "property",
      "value": "{canonical}#features-list",
      "source": "canonical URL",
      "issues": [],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on bugfix/nisal"
      }
    },
    {
      "row": 123,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "name",
      "status": "new",
      "kind": "property",
      "value": "the page H1, \"Pine Script Generator Features for TradingView Strategies\", not an invented title such as \"PineGen AI Core Capabilities\"",
      "source": "features CMS h1, else metaTitle, else \"PineGen AI Features\" (FeaturesPageClient.tsx, a visually hidden H1)",
      "issues": [
        "N2"
      ],
      "decisions": []
    },
    {
      "row": 124,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "numberOfItems",
      "status": "new",
      "kind": "property",
      "value": "counted from the list, never typed (10 today)",
      "source": "same list",
      "issues": [
        "N2"
      ],
      "decisions": []
    },
    {
      "row": 125,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "description",
      "status": "skip",
      "kind": "property",
      "value": "leave out: /features shows no intro text (the CMS introText field isn't rendered). nisal types its own sentence",
      "source": "none",
      "issues": [
        "N2"
      ],
      "decisions": []
    },
    {
      "row": 126,
      "node": "ItemList",
      "group": "Content blocks",
      "property": "itemListElement",
      "status": "new",
      "kind": "property",
      "value": "one ListItem per visible feature section",
      "source": "features CMS sections, only those whose isVisible isn't false (FeaturesPageClient.tsx)",
      "issues": [
        "N2"
      ],
      "decisions": [
        "D10"
      ],
      "branch": {
        "state": "part",
        "note": "partly done on bugfix/nisal"
      }
    },
    {
      "row": 127,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "position",
      "status": "new",
      "kind": "property",
      "value": "1, 2, 3 … in page order",
      "source": "rendered sections",
      "issues": [],
      "decisions": []
    },
    {
      "row": 128,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "name",
      "status": "new",
      "kind": "property",
      "value": "the section heading as shown, for example \"Real-Time Code Compilation and Validation\"",
      "source": "features CMS sections[].title",
      "issues": [
        "N2"
      ],
      "decisions": []
    },
    {
      "row": 129,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "url",
      "status": "new",
      "kind": "property",
      "value": "{canonical}#{section id}: /features#instant-code-generation on /features, /uk/features#instant-code-generation on /uk/features. Every section already has an id on the live page, and the overview on fix/feature-page links to the same ids",
      "source": "features CMS sections[].id, which each section component prints as its HTML id",
      "issues": [
        "N2"
      ],
      "decisions": []
    },
    {
      "row": 130,
      "node": "ListItem",
      "group": "Content blocks",
      "property": "description",
      "status": "new",
      "kind": "property",
      "value": "the first sentence of the section's body, as shown",
      "source": "features CMS sections[].body, else whatIsIt.body[0] (four section components render it), else subtitle",
      "issues": [],
      "decisions": []
    },
    {
      "row": 131,
      "node": "Home",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "fix",
      "kind": "template",
      "value": "about → #organization; mainEntity → #softwareapplication; hasPart → #faq; no breadcrumb",
      "source": "",
      "issues": [
        "R1",
        "R2"
      ],
      "decisions": []
    },
    {
      "row": 132,
      "node": "Home",
      "group": "Page templates and routes",
      "property": "SoftwareApplication",
      "status": "fix",
      "kind": "template",
      "value": "the full shared node, with offers in the page's currency: USD on / and /us, GBP on /uk, and so on",
      "source": "",
      "issues": [
        "S16",
        "N16"
      ],
      "decisions": []
    },
    {
      "row": 133,
      "node": "Home",
      "group": "Page templates and routes",
      "property": "FAQPage",
      "status": "decide",
      "kind": "template",
      "value": "home FAQ, only on the URL that owns it",
      "source": "",
      "issues": [
        "S12"
      ],
      "decisions": [
        "D3"
      ],
      "resolution": {
        "decision": "D3",
        "effect": "print-when-owned",
        "note": "Home prints its FAQPage only where it owns the FAQ set."
      }
    },
    {
      "row": 134,
      "node": "Features",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "new",
      "kind": "template",
      "value": "about → #softwareapplication; mainEntity → #features-list; breadcrumb Home › Features (regional: /uk › /uk/features)",
      "source": "",
      "issues": [
        "S27"
      ],
      "decisions": []
    },
    {
      "row": 135,
      "node": "Features",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 136,
      "node": "Features",
      "group": "Page templates and routes",
      "property": "SoftwareApplication",
      "status": "new",
      "kind": "template",
      "value": "the shared node with featureList and without offers: /features shows no prices",
      "source": "",
      "issues": [
        "S16"
      ],
      "decisions": []
    },
    {
      "row": 137,
      "node": "Features",
      "group": "Page templates and routes",
      "property": "ItemList",
      "status": "new",
      "kind": "template",
      "value": "the visible feature sections, generated from the CMS",
      "source": "",
      "issues": [
        "N2"
      ],
      "decisions": [
        "D10"
      ]
    },
    {
      "row": 138,
      "node": "Pricing",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "fix",
      "kind": "template",
      "value": "mainEntity → #softwareapplication; breadcrumb Home › Pricing",
      "source": "",
      "issues": [
        "S4",
        "R1"
      ],
      "decisions": []
    },
    {
      "row": 139,
      "node": "Pricing",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 140,
      "node": "Pricing",
      "group": "Page templates and routes",
      "property": "SoftwareApplication",
      "status": "fix",
      "kind": "template",
      "value": "the full shared node, @id /#softwareapplication (today /pricing#application), with offers in the page's currency: one Offer per card, the same numbers as the cards",
      "source": "",
      "issues": [
        "S5",
        "S16",
        "N16"
      ],
      "decisions": [
        "D2"
      ]
    },
    {
      "row": 141,
      "node": "Pricing",
      "group": "Page templates and routes",
      "property": "FAQPage",
      "status": "decide",
      "kind": "template",
      "value": "pricing FAQ, only on the URL that owns it",
      "source": "",
      "issues": [
        "S12"
      ],
      "decisions": [
        "D3"
      ],
      "resolution": {
        "decision": "D3",
        "effect": "print-when-owned",
        "note": "Pricing prints its FAQPage only where it owns the FAQ set."
      }
    },
    {
      "row": 142,
      "node": "FAQ hub",
      "group": "Page templates and routes",
      "property": "WebPage as FAQPage",
      "status": "fix",
      "kind": "template",
      "value": "one node: url = the real canonical (today /uk/faq, a redirect); inLanguage from the map (today country codes); mainEntity = only the questions in the HTML at load",
      "source": "",
      "issues": [
        "S1",
        "S2",
        "S3",
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 143,
      "node": "FAQ hub",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "fix",
      "kind": "template",
      "value": "Home › FAQ; regional pages start at the regional home",
      "source": "",
      "issues": [
        "S2"
      ],
      "decisions": []
    },
    {
      "row": 144,
      "node": "FAQ hub",
      "group": "Page templates and routes",
      "property": "Organization, WebSite copies, category ItemLists, Speakable",
      "status": "drop",
      "kind": "template",
      "value": "removed",
      "source": "",
      "issues": [
        "S10",
        "S15",
        "S23"
      ],
      "decisions": []
    },
    {
      "row": 145,
      "node": "Contact",
      "group": "Page templates and routes",
      "property": "ContactPage",
      "status": "fix",
      "kind": "template",
      "value": "about → #organization (its contactPoint); breadcrumb Home › Contact us",
      "source": "",
      "issues": [
        "S27"
      ],
      "decisions": []
    },
    {
      "row": 146,
      "node": "Contact",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 147,
      "node": "Contact",
      "group": "Page templates and routes",
      "property": "FAQPage",
      "status": "decide",
      "kind": "template",
      "value": "contact FAQ, only on the URL that owns it",
      "source": "",
      "issues": [
        "S12"
      ],
      "decisions": [
        "D3"
      ],
      "resolution": {
        "decision": "D3",
        "effect": "print-when-owned",
        "note": "Contact prints its FAQPage only where it owns the FAQ set."
      }
    },
    {
      "row": 148,
      "node": "About",
      "group": "Page templates and routes",
      "property": "AboutPage",
      "status": "fix",
      "kind": "template",
      "value": "about and mainEntity → #organization; breadcrumb Home › About us",
      "source": "",
      "issues": [
        "S18"
      ],
      "decisions": []
    },
    {
      "row": 149,
      "node": "About",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 150,
      "node": "User manual",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "new",
      "kind": "template",
      "value": "mainEntity → #manual; breadcrumb Home › User Manual (regional: /fr › Manuel PineGen AI)",
      "source": "",
      "issues": [
        "S27",
        "N10"
      ],
      "decisions": []
    },
    {
      "row": 151,
      "node": "User manual",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels; /help-center is only a redirect, so it isn't a level",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 152,
      "node": "User manual",
      "group": "Page templates and routes",
      "property": "TechArticle",
      "status": "new",
      "kind": "template",
      "value": "the manual itself, about → #softwareapplication",
      "source": "",
      "issues": [
        "N10"
      ],
      "decisions": []
    },
    {
      "row": 153,
      "node": "Info page",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "new",
      "kind": "template",
      "value": "breadcrumb Home › Page",
      "source": "",
      "issues": [
        "S27"
      ],
      "decisions": []
    },
    {
      "row": 154,
      "node": "Info page",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 155,
      "node": "Info page",
      "group": "Page templates and routes",
      "property": "FAQPage",
      "status": "keep",
      "kind": "template",
      "value": "only on /earn-credit (referral FAQ)",
      "source": "",
      "issues": [],
      "decisions": []
    },
    {
      "row": 156,
      "node": "Info page",
      "group": "Page templates and routes",
      "property": "dateModified",
      "status": "new",
      "kind": "template",
      "value": "legal pages: the \"Last updated\" date shown on the page (lastUpdated from lib/cms/load-legal-policy.ts)",
      "source": "",
      "issues": [],
      "decisions": []
    },
    {
      "row": 157,
      "node": "Collection",
      "group": "Page templates and routes",
      "property": "CollectionPage",
      "status": "fix",
      "kind": "template",
      "value": "its own canonical URL (today the category pages say /resources); mainEntity → #itemlist; breadcrumb Home › Resources › Category",
      "source": "",
      "issues": [
        "S6"
      ],
      "decisions": []
    },
    {
      "row": 158,
      "node": "Collection",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "new",
      "kind": "template",
      "value": "2 or 3 levels",
      "source": "",
      "issues": [
        "S22"
      ],
      "decisions": []
    },
    {
      "row": 159,
      "node": "Collection",
      "group": "Page templates and routes",
      "property": "ItemList",
      "status": "new",
      "kind": "template",
      "value": "the posts in the server HTML",
      "source": "",
      "issues": [
        "S27",
        "E3"
      ],
      "decisions": []
    },
    {
      "row": 160,
      "node": "Article",
      "group": "Page templates and routes",
      "property": "WebPage",
      "status": "fix",
      "kind": "template",
      "value": "mainEntity → #article; hasPart → #faq when the post has an FAQ; breadcrumb Home › Resources › Category › Post (guides: Home › Guide)",
      "source": "",
      "issues": [
        "S22",
        "S24"
      ],
      "decisions": []
    },
    {
      "row": 161,
      "node": "Article",
      "group": "Page templates and routes",
      "property": "BlogPosting / Article",
      "status": "fix",
      "kind": "template",
      "value": "the full Article node",
      "source": "",
      "issues": [
        "S7",
        "S8",
        "S17"
      ],
      "decisions": []
    },
    {
      "row": 162,
      "node": "Article",
      "group": "Page templates and routes",
      "property": "Person",
      "status": "fix",
      "kind": "template",
      "value": "inline @id, name, url of the author page",
      "source": "",
      "issues": [
        "S21"
      ],
      "decisions": []
    },
    {
      "row": 163,
      "node": "Article",
      "group": "Page templates and routes",
      "property": "FAQPage",
      "status": "fix",
      "kind": "template",
      "value": "the post's FAQ from Strapi FAQ",
      "source": "",
      "issues": [
        "S25"
      ],
      "decisions": []
    },
    {
      "row": 164,
      "node": "Article",
      "group": "Page templates and routes",
      "property": "HowTo, Speakable, /resources CollectionPage copy",
      "status": "drop",
      "kind": "template",
      "value": "removed",
      "source": "",
      "issues": [
        "S6",
        "S10",
        "S11"
      ],
      "decisions": []
    },
    {
      "row": 165,
      "node": "Author",
      "group": "Page templates and routes",
      "property": "ProfilePage",
      "status": "fix",
      "kind": "template",
      "value": "mainEntity → #person, or the Organization for a company account such as ranga-technologies (N31); dateCreated and dateModified from the Strapi author record; breadcrumb Home › Resources › Author",
      "source": "",
      "issues": [
        "S6",
        "N31"
      ],
      "decisions": [
        "D8",
        "D15"
      ]
    },
    {
      "row": 166,
      "node": "Author",
      "group": "Page templates and routes",
      "property": "BreadcrumbList",
      "status": "keep",
      "kind": "template",
      "value": "3 levels",
      "source": "",
      "issues": [],
      "decisions": []
    },
    {
      "row": 167,
      "node": "Author",
      "group": "Page templates and routes",
      "property": "Person",
      "status": "fix",
      "kind": "template",
      "value": "the full node",
      "source": "",
      "issues": [
        "S21"
      ],
      "decisions": []
    },
    {
      "row": 168,
      "node": "Author",
      "group": "Page templates and routes",
      "property": "ItemList",
      "status": "new",
      "kind": "template",
      "value": "the author's posts (optional)",
      "source": "",
      "issues": [],
      "decisions": []
    },
    {
      "row": 169,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "SpeakableSpecification",
      "status": "drop",
      "kind": "banned",
      "value": "free-floating node; its cssSelector values #main-article-content and [data-faq-answer] exist nowhere on demo (bugfix/nisal adds id=\"main-article-content\" to posts only)",
      "source": "aeo.ts builders, FAQ builder, branch composer.ts",
      "issues": [
        "S10"
      ],
      "decisions": [
        "D4"
      ]
    },
    {
      "row": 170,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "HowTo, HowToStep",
      "status": "decide",
      "kind": "banned",
      "value": "auto-built from body text as \"How to {title}\". Google ended HowTo rich results in 2023",
      "source": "extractHowToSteps in aeo.ts; doc §8, §11",
      "issues": [
        "S11"
      ],
      "decisions": [
        "D4"
      ],
      "resolution": {
        "decision": "D4",
        "effect": "drop",
        "note": "HowTo and HowToStep are removed everywhere, posts and guides included."
      }
    },
    {
      "row": 171,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "WebSite SearchAction",
      "status": "drop",
      "kind": "banned",
      "value": "the search URL does nothing",
      "source": "buildRootAeoGraph",
      "issues": [
        "S14"
      ],
      "decisions": [
        "D4"
      ]
    },
    {
      "row": 172,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "SoftwareApplication on every page",
      "status": "drop",
      "kind": "banned",
      "value": "root-layout copy with no @id",
      "source": "buildRootAeoGraph",
      "issues": [
        "S16"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 173,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Organization and WebSite inside page graphs",
      "status": "drop",
      "kind": "banned",
      "value": "copies on FAQ pages",
      "source": "buildFaqAeoGraph.ts",
      "issues": [
        "S15",
        "S23"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 174,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Old WebPage with offers",
      "status": "drop",
      "kind": "banned",
      "value": "/pricing only",
      "source": "app/pricing/page.tsx → generatePricingSchema",
      "issues": [
        "S4"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 175,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "CollectionPage on every /resources/* page",
      "status": "drop",
      "kind": "banned",
      "value": "from the resources layout",
      "source": "app/resources/layout.tsx",
      "issues": [
        "S6"
      ],
      "decisions": [],
      "branch": {
        "state": "ok",
        "note": "done on fix/schema-issues"
      }
    },
    {
      "row": 176,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Old builder module",
      "status": "drop",
      "kind": "banned",
      "value": "hard-coded domain, duplicates of aeo.ts",
      "source": "lib/seo/schema.ts",
      "issues": [
        "S17"
      ],
      "decisions": []
    },
    {
      "row": 177,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Service with areaServed",
      "status": "drop",
      "kind": "banned",
      "value": "imported in 8 regional homes, never printed",
      "source": "generateRegionalServiceSchema",
      "issues": [
        "S26"
      ],
      "decisions": []
    },
    {
      "row": 178,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Schema on redirecting routes",
      "status": "drop",
      "kind": "banned",
      "value": "/trial, /referrals and /pine-scripts-ai never render",
      "source": "app/trial/layout.tsx, app/referrals/page.tsx, app/pine-scripts-ai/page.tsx",
      "issues": [
        "S9",
        "S26",
        "N28"
      ],
      "decisions": []
    },
    {
      "row": 179,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Second product @id",
      "status": "decide",
      "kind": "banned",
      "value": "/pricing#application",
      "source": "buildSoftwareApplicationAeoGraph",
      "issues": [
        "S16"
      ],
      "decisions": [
        "D2"
      ],
      "resolution": {
        "decision": "D2",
        "effect": "drop",
        "note": "There is one product @id: the site-wide /#softwareapplication."
      }
    },
    {
      "row": 180,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Hand-typed product and feature lists",
      "status": "drop",
      "kind": "banned",
      "value": "three lists on bugfix/nisal: home featureList (9), features featureList (8) and the ItemList (8). Don't merge them; generate from the features CMS",
      "source": "aeo.ts on the branch",
      "issues": [
        "N2"
      ],
      "decisions": [
        "D10"
      ]
    },
    {
      "row": 181,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Second full product copy",
      "status": "drop",
      "kind": "banned",
      "value": "nisal's /features prints its own SoftwareApplication with 3 offers, while the home copy has 4",
      "source": "buildFeaturesPageAeoGraph on the branch",
      "issues": [
        "N3"
      ],
      "decisions": []
    },
    {
      "row": 182,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Author type guessed from the name",
      "status": "drop",
      "kind": "banned",
      "value": "nisal makes any author whose name contains \"technologies\", \"team\", \"pinegen\", \"ltd\" and so on an Organization",
      "source": "buildArticleAeoGraph on the branch",
      "issues": [
        "N5"
      ],
      "decisions": []
    },
    {
      "row": 183,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "FAQ answer rewritten in code",
      "status": "drop",
      "kind": "banned",
      "value": "nisal replaces one answer with a regex in cleanItems; fix the wording in the CMS and messages/en.json only",
      "source": "lib/faq/inlineFaqDefaults.ts on the branch",
      "issues": [
        "N6"
      ],
      "decisions": []
    },
    {
      "row": 184,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Schema on not-found pages",
      "status": "drop",
      "kind": "banned",
      "value": "missing posts and authors print the /resources CollectionPage and Speakable",
      "source": "app/resources/layout.tsx",
      "issues": [
        "N7"
      ],
      "decisions": []
    },
    {
      "row": 185,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "VideoObject for the /features clips",
      "status": "skip",
      "kind": "banned",
      "value": "the 10 clips are muted, looping and loaded in the browser. Google shows video results only when a video is the page's main content",
      "source": "S27 in the audit suggested it",
      "issues": [
        "S27"
      ],
      "decisions": []
    },
    {
      "row": 186,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "HowTo for the manual's steps",
      "status": "skip",
      "kind": "banned",
      "value": "the steps stay plain content; HowTo rich results ended in 2023",
      "source": "none",
      "issues": [],
      "decisions": [
        "D4"
      ]
    },
    {
      "row": 187,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "WebApplication in HeroShell.tsx",
      "status": "drop",
      "kind": "banned",
      "value": "an unused component's own product node: provider, DeveloperApplication and a $0 \"Free trial available\" offer",
      "source": "app/components/HeroShell.tsx",
      "issues": [
        "S26"
      ],
      "decisions": []
    },
    {
      "row": 188,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Offer for a plan that is switched off",
      "status": "drop",
      "kind": "banned",
      "value": "Enterprise $999 while it is disabled: true",
      "source": "buildRootAeoGraph (0–999, 4 offers); nisal's home copy",
      "issues": [
        "N17"
      ],
      "decisions": []
    },
    {
      "row": 189,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "USD offers on pages that show another currency",
      "status": "drop",
      "kind": "banned",
      "value": "0–999 USD and 0 USD on the 27 non-USD home and pricing pages",
      "source": "buildRootAeoGraph, PricingWithCms.tsx",
      "issues": [
        "N16"
      ],
      "decisions": []
    },
    {
      "row": 190,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "unitText: \"MONTH\" in a price specification",
      "status": "skip",
      "kind": "banned",
      "value": "free text where standard codes exist: billingDuration P1M, unitCode MON",
      "source": "the snippet shared for review",
      "issues": [],
      "decisions": [
        "D6"
      ]
    },
    {
      "row": 191,
      "node": "Removed or not planned",
      "group": "Removed or not planned",
      "property": "Page graph on noindex guides",
      "status": "drop",
      "kind": "banned",
      "value": "ai-powered-strategies prints BlogPosting, BreadcrumbList and FAQPage although it is noindex",
      "source": "app/learn-in-depth/[slug]/page.tsx",
      "issues": [
        "N30",
        "18 Nov"
      ],
      "decisions": [
        "D18"
      ]
    }
  ]
};
