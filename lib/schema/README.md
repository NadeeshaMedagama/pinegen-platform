# PineGen AI · Schema Platform (`lib/schema`)

Server-side JSON-LD structured-data platform for PineGen AI (`https://www.pinegen.ai`).

Every public page declares its template once through `<PageSchema input={...} />` (`app/components/seo/PageSchema.tsx`), while `app/layout.tsx` prints the site-wide root graph (`Organization` + `WebSite`) once per HTML document. Pages import only from `@/lib/schema` and `@/app/components/seo/PageSchema`; client components (`"use client"`) never import `@/lib/schema` or `lib/currency/rates.server`.

The target output is defined by `docs/schema-platform/schema-attributes-tree.html` (v8), extracted as data into `lib/schema/spec/attributeTree.ts`.

### Key Platform Rules

- **Dates (`D16` revised):** Because Strapi v5 overwrites `publishedAt` on every re-publish, `getPostPublishDate()` (`app/lib/resourceDates.ts`) uses stable `createdAt` first (falling back to `publishedAt`, never current time) for visible `"Publish Date"`, `datePublished`, and `sort=createdAt:desc` list queries. `getPostModifiedDate()` returns the latest of `updatedAt`, `publishedAt`, and `createdAt` (never earlier than `datePublished`) for visible `"Last Updated"` and `dateModified`.
- **Social & schema images (`P10-Q1` / Bug 4):** `withDefaultSocialImages()` (`app/lib/ogImage.ts`) and `ImageService` emit real Strapi cover dimensions (e.g. `1140×520`) in `og:image`, `twitter:image`, and `WebPage.primaryImageOfPage`, omitting dimensions on custom images when unknown and applying `1200×630` only to the default `/og.png?v=20250330` share image.
- **Noindex & canonical guard (`P10-Q4`):** `SchemaPlatform` suppresses the page `@graph` whenever a route's `robots` is `noindex` or its canonical points to another URL.
- **Crawler routing parity (`N13` / Bug 2):** Crawlers skip only visitor-country/cookie geo-redirects; every URL-only redirect applies identically to browsers and search engines in both `lib/geo/proxy-geo-redirect.ts` and `cloudflare-workers/geo-router/src/index.ts`.

---

## 1. Architecture: Level Tree & Template Tree

### 1.1 Node Level Tree (L0 → L5 + Inline Values)

Every schema node inherits from abstract `SchemaNode` (`lib/schema/core/SchemaNode.ts`), validates its input with Zod v4 `safeParse` (never throwing in SSR render paths), and belongs to one fixed level (`lib/schema/core/level-nodes/`):

```text
SchemaNode (abstract)
├── SiteNode (L0 — root layout script only, id="organization-ldjson")
│   ├── OrganizationNode          https://www.pinegen.ai/#organization
│   └── WebSiteNode               https://www.pinegen.ai/#website
├── PageNode (L1 — exactly one per page graph, @id = {canonical}#webpage)
│   ├── WebPageNode               WebPage (Home, Features, Pricing, UserManual, Info, Article, unowned FAQ hub)
│   ├── AboutPageNode             AboutPage (/about-us)
│   ├── ContactPageNode           ContactPage (Contact routes)
│   ├── FaqHubPageNode            FAQPage (owned FAQ hub routes)
│   ├── CollectionPageNode        CollectionPage (/resources, /resources/{category})
│   └── ProfilePageNode           ProfilePage (/resources/authors/{slug})
├── PagePartNode (L2 — top-level siblings in the page @graph, linked by @id)
│   ├── SoftwareApplicationNode   https://www.pinegen.ai/#softwareapplication (Home, Features, Pricing only)
│   ├── BreadcrumbListNode        {canonical}#breadcrumb
│   ├── FaqSectionNode            {canonical}#faq (inline FAQ sections)
│   ├── FeaturesItemListNode      {canonical}#features-list
│   ├── PostItemListNode          {canonical}#itemlist
│   ├── TechArticleNode           {canonical}#manual
│   ├── ArticleNode               {canonical}#article (BlogPosting or Article)
│   ├── PersonNode                {authorUrl}#person
│   └── AuthorOrganizationNode    {authorUrl}#organization (D8 explicit Organization author)
├── ChildNode (L3 — embedded inside L2 parents)
│   ├── AggregateOfferNode        {canonical}#offers (inside SoftwareApplication on Home & Pricing)
│   ├── BreadcrumbItemNode        ListItem (inside BreadcrumbList)
│   ├── FeatureListItemNode       ListItem (inside FeaturesItemList)
│   ├── PostListItemNode          ListItem (inside PostItemList)
│   └── QuestionNode              {canonical}#faq-question-{n} (inside FAQPage)
├── GrandchildNode (L4 — embedded inside L3 children)
│   ├── OfferNode                 Offer (inside AggregateOffer)
│   └── AnswerNode                Answer (inside Question, plain text via toPlainText)
├── LeafNode (L5 — embedded inside L4 grandchildren)
│   └── UnitPriceSpecificationNode  UnitPriceSpecification (P1M/MON & P1Y/ANN inside paid Offer)
└── InlineValue (value objects embedded where needed, no @id)
    ├── ImageObjectValue          ImageObject (logo, primaryImageOfPage, screenshot)
    ├── ContactPointValue         ContactPoint (Organization.contactPoint)
    └── ParentOrganizationValue   Organization (Organization.parentOrganization)
```

### 1.2 Template Inheritance Tree (T0 → T1 → T2)

Every page graph runs through the template-method pipeline in `BasePageTemplate`:
`Zod safeParse` → `CanonicalUrlService.validate` → `LanguageService.contentLanguage` → `buildNodes()` → `GraphLinker.link()` → `SchemaValidator.check()` (11 runtime checks).

```text
BasePageTemplate (T0 — lib/schema/templates/BasePageTemplate.ts)
├── ProductPageTemplate (T1 — shared SoftwareApplication + offers builder)
│   ├── HomeTemplate              template: "home"           (16 routes)
│   ├── FeaturesTemplate          template: "features"       (15 routes)
│   └── PricingTemplate           template: "pricing"        (15 routes)
├── SupportPageTemplate (T1)
│   ├── FaqHubTemplate            template: "faqHub"         (15 routes)
│   ├── ContactTemplate           template: "contact"        (15 routes)
│   └── UserManualTemplate        template: "userManual"     (12 routes)
├── CompanyPageTemplate (T1)
│   ├── AboutTemplate             template: "about"          (1 route)
│   └── InfoTemplate              template: "info"           (6 routes)
└── ContentPageTemplate (T1 — shared Resources breadcrumb + PostItemList builder)
    ├── CollectionTemplate        template: "collection"     (2 route files)
    ├── ArticleTemplate (abstract T2)
    │   ├── BlogPostTemplate      template: "article", variant: "blogPost" (/resources/[slug]/[postSlug], legacy /[slug])
    │   └── GuideTemplate         template: "article", variant: "guide"    (/learn-in-depth/[slug])
    └── AuthorTemplate            template: "author"         (1 route file)
```

Totals: **100** schema routes across **11** templates (`13` classes), plus **34** non-schema routes (`13` redirects + `21` app/account screens) = **134** `app/**/page.tsx` files mapped in `lib/schema/spec/routeTemplates.ts`.

---

## 2. How-To Guides

### 2.1 Add a new page (existing template)

1. Make the route a Server Component (split interactive UI into a `*Client.tsx` component if needed).
2. Load CMS/content data once and compute canonical URL via `getSchemaPlatform().services.canonicalUrl.build(region, path)`.
3. Render `<PageSchema input={{ template: "...", page: { canonicalUrl, title, description, region }, ... }} />` alongside the page UI.
4. Register the new `app/<route>/page.tsx` file in `lib/schema/spec/routeTemplates.ts` and update `SCHEMA_ROUTE_COUNT` / `NO_SCHEMA_ROUTE_COUNT` / `TOTAL_ROUTE_COUNT`.
5. Run `npm run test:schema` (Coverage Test 1 verifies every `app/**/page.tsx` is mapped and declares its template).

### 2.2 Add a new template

1. Add the new `TemplateId` union member in `lib/schema/core/types.ts`.
2. Add its input interface and Zod `safeParse` schema in `lib/schema/templates/PageSchemaInput.ts` (wire it into `parseTemplateInput`).
3. Create `lib/schema/templates/<category>/<Name>Template.ts` extending the right T1 base (`ProductPageTemplate`, `SupportPageTemplate`, `CompanyPageTemplate`, or `ContentPageTemplate`), implementing `allowedPageTypes()`, `allowedPartTypes()`, and `buildNodes()`.
4. Register the class in `lib/schema/templates/TemplateRegistry.ts`.
5. Export the new input type from `lib/schema/index.ts`.
6. Add a golden test in `lib/schema/__tests__/templates/goldenTemplates.test.ts` and add a sample input to Coverage Test 2 in `lib/schema/__tests__/spec/attributeTreeCoverage.test.ts`.

### 2.3 Add a new node

1. Pick the exact level (`L0`–`L5` or `InlineValue`) and create `lib/schema/nodes/<level-folder>/<Name>Node.ts` (one class per file, matching the class name).
2. Validate inputs with Zod `safeParse` using shared field validators from `lib/schema/core/fields.ts` (never throw in render paths; return `null` from `properties()` when required data is missing).
3. If the node needs an `@id` pattern, add a method to `SchemaIds` in `lib/schema/ids.ts`.
4. Ensure every printed `@type` and property is allowed by `lib/schema/spec/attributeTree.ts` and not banned in `lib/schema/config/banned.ts`.
5. Add unit tests in `lib/schema/__tests__/nodes/<Name>Node.test.ts` starting with `/** @jest-environment node */`.

### 2.4 Add a new country / region

1. Add the region entry (currency, symbol, locale, hreflang, `basePath`, `pricingBaseUSD`) in `config/regions.ts` and `config/seoConfig.ts`, and add its locale to `lib/cms/cms-locales.ts`.
2. Add its fallback exchange rate to `STATIC_BUILD_EXCHANGE_RATES` (or `PEGGED_EXCHANGE_RATES` if pegged) in `lib/currency/rates.server.ts`.
3. Add the region code to `REGION_CODES` and `regionCodeSchema` in `lib/schema/templates/PageSchemaInput.ts`.
4. Scaffold the regional routes (or use `scripts/create-country.ps1`) pointing at the shared server page components (`HomeLandingWithCms`, `PricingWithCms`, `FeaturesPageWithCms`, `GeoFaqPage`, `GeoContactPage`, `ManualCategoryRoute`) — layouts should NOT emit JSON-LD.
5. Add any custom fallback SEO titles/descriptions in `lib/cms/support-route-seo-defaults.ts` and register the new `app/<cc>/**/page.tsx` files in `lib/schema/spec/routeTemplates.ts`.
6. Verify `<html lang>` / `dir` / `inLanguage` in `lib/schema/__tests__/services/LanguageService.test.ts` and `rootLayoutAndLanguage.test.ts`.

---

## 3. Running Checks

| Check | Command | Notes |
|---|---|---|
| **Hermetic schema test suite** | `npm run test:schema` | Runs `jest.schema.config.js` with network blocked, `.env` unloaded, and DB/Stripe stubbed. Never use default `npm test` for schema-only verification. |
| **Strict schema TypeScript check** | `npx tsc -p tsconfig.schema.json --noEmit` | Must report **0 errors** across `lib/schema`, `lib/currency`, `lib/pricing`, `app/components/seo`, `test/schema`, and `scripts/schema`. |
| **Repo-wide TypeScript check** | `npx tsc -p tsconfig.json --noEmit --incremental false` | Must add **0 new errors** compared with `qa` (`DECISIONS.md` P0-4). |
| **Rebuild spec tree data** | `npx tsx scripts/schema/extract-attribute-tree.ts` | Regenerates `lib/schema/spec/attributeTree.ts` from `docs/schema-platform/schema-attributes-tree.html`. |
| **Live-site schema check** | `npx tsx scripts/schema/live-check.ts [sitemapUrl]` | Run manually by a person against production or a preview URL (default: `https://www.pinegen.ai/sitemap.xml`). Rate-limited to ≤ 2 req/s, 15 s timeout, writes `schema-live-report.md`, exits non-zero on failure. Never runs in Jest or CI. |

---

## 4. Status & Verification Results (Live vs This Branch)

Verified locally on `feature/nadeesha/schema-platform` (23 Nov 2026):

- **`npm run test:schema`:** **76 / 76 suites**, **939 / 939 tests** passing (0 failures, 0 real `serverLogger` console lines).
- **`npx tsc -p tsconfig.schema.json --noEmit`:** **0 errors**.
- **`npx tsc -p tsconfig.json --noEmit --incremental false`:** **0 new errors** (only the 10 pre-existing `qa` errors in 5 unrelated non-schema test files).
- **`npm run test:geo-worker-sync`:** **passes**.
- **`CI=true npm run build`:** **passes**.
- **`scripts/schema/live-check.ts` (full local sitemap):** **225 / 225 passed** (223 sitemap URLs + 2 not-found probes, **0 failures**, **0 warnings**).

### Before / After Summary

| Issue | Live `pinegen.ai` | This Branch |
|---|---:|---:|
| Schema.org validator errors (`Org: N err`) | 590 | **0** |
| Removed markup (`Speakable`, `HowTo`, `SearchAction`, `Organization.inLanguage`, `WebPage.publisher`) | 590 | **0** |
| Duplicate `Speakable` (`2x Speakable`) | 272 | **0** |
| Misplaced schema types | 514 | **0** |
| Raw slug breadcrumbs (e.g. `pinegen-ai-blogs`) | 269 | **0** |
| Missing `image` on articles | 270 | **0** |
| Blog soft-404s printing schema | 16 | **0** (real HTTP `404`, no page schema) |
| `noindex` pages printing page schema | 19 | **0** (`/email-unsubscribe` also `noindex`) |
| Duplicate `@id` collisions | 259 | **0** |
| Price errors (format / offers ≠ cards) | 590 / 19 | **0 / 0** |
| Regional features canonical mismatch (`/us`, `/uk`, `/au`, `/sg`) | — | **0** (`url`, `@id`, breadcrumb === canonical) |
| Browser vs Googlebot mismatch on unknown regional paths | 0 | **0** (both get identical `302`; bots skip IP/cookie geo-redirects only) |
| Articles with `dateModified < datePublished` or shifted publish dates | 0 | **0 / 119** (`createdAt` publish date, `max(updatedAt, publishedAt, createdAt)` modified date) |
| Strapi cover `og:image` / `primaryImageOfPage` fake `1200×630` | — | **0 / 119** (real Strapi dimensions `1140×520`, omitted if unknown) |
| Mixed-language FAQ / Contact breadcrumbs (`/fr`, `/tr`, `/sa`) | — | **0** (all localized via `resolveBreadcrumbLabels`) |
| FAQ questions not matching rendered page text | 17 | **0** (`toPlainText` strips Markdown backticks on page & schema) |
| Sitemap URLs that redirect or are `noindex` | 14 of 231 | **0 of 223** |
| Fixable multi-hop redirect chains | 30 | **0** (only 4 expected unauthenticated app→`/login` redirects remain) |
| `scripts/schema/live-check.ts` | — | **225 / 225** (0 errors, 0 warnings) |
