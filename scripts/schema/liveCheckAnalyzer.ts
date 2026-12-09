/**
 * Pure, zero-network HTML & JSON-LD analyzer and Markdown report builder for
 * `scripts/schema/live-check.ts` (spec: A10 Live column · Phase 9 step 3).
 *
 * Kept separate from the CLI network runner so every A10 live check can be unit-tested
 * hermetically without touching the network.
 */
import { BARE_COUNTRY_CODES, BANNED_TYPES, FALLBACK_PERSON_NAME, bannedPropertiesFor } from "@/lib/schema/config/banned";
import { absoluteUrl, currencyCode, isoDate, languageTag, priceString } from "@/lib/schema/core/fields";
import { stringProp, typesOf } from "@/lib/schema/core/graphWalk";
import { toPlainText } from "@/lib/schema/core/plainText";
import { stableStringify } from "@/lib/schema/core/stableJson";
import { isRecord, type JsonLd } from "@/lib/schema/core/types";
import { SchemaIds } from "@/lib/schema/ids";
import { ATTRIBUTE_TREE } from "@/lib/schema/spec/attributeTree";

export type CheckSeverity = "error" | "warn";

export interface LiveCheckIssue {
  readonly check: string;
  readonly severity: CheckSeverity;
  readonly message: string;
}

export interface ParsedJsonLdScript {
  readonly id: string | null;
  readonly raw: string;
  readonly parsed: unknown | null;
  readonly parseError: string | null;
}

export interface HtmlHreflangLink {
  readonly hreflang: string;
  readonly href: string;
}

export interface HtmlPageFacts {
  readonly canonical: string | null;
  readonly htmlLang: string | null;
  readonly htmlDir: string | null;
  readonly hreflangs: readonly HtmlHreflangLink[];
  readonly title: string | null;
  readonly h1: string | null;
  readonly ogImage: string | null;
  readonly robots: string | null;
  readonly robotsTags: readonly string[];
  readonly authorByline: string | null;
  readonly plainBodyText: string;
  readonly authorLinks: readonly string[];
  readonly jsonLdScripts: readonly ParsedJsonLdScript[];
}

export interface LivePageCheckResult {
  readonly url: string;
  readonly status: number;
  readonly canonical: string | null;
  readonly issues: readonly LiveCheckIssue[];
  readonly faqSetKey: string | null;
  readonly faqFingerprint: string | null;
  readonly authorLinks: readonly string[];
  readonly hasOffers: boolean;
}

export interface LiveCheckRunSummary {
  readonly sitemapUrl: string;
  readonly generatedAt: string;
  readonly totalUrls: number;
  readonly results: readonly LivePageCheckResult[];
  readonly notFoundResults: readonly LivePageCheckResult[];
  readonly authorLinkResults: readonly LivePageCheckResult[];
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
  Organization: ["name", "@id", "url", "sameAs"],
  UnitPriceSpecification: ["price", "priceCurrency", "billingDuration", "unitCode"],
  Person: ["@id", "name", "url"],
};

const D11_MANUAL_HREFLANG_EXCEPTION_PATHS = new Set([
  "/tr/user-manual",
  "/sa/user-manual",
]);

const PRODUCT_ALLOWED_PATH_RE =
  /^\/(?:(?:ae|ar|au|ca|fr|nl|ph|pl|sa|sg|th|tr|uk|us|za)(?:\/(?:pricing|features))?|pricing|features)?\/?$/i;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .trim();
}

/** Parse a `<urlset>` or `<sitemapindex>` XML document into page URLs and child sitemap URLs. */
export function parseSitemapXml(xml: string): {
  readonly urls: readonly string[];
  readonly childSitemaps: readonly string[];
} {
  const urls: string[] = [];
  const childSitemaps: string[] = [];

  const sitemapBlocks = xml.match(/<sitemap\b[^>]*>[\s\S]*?<\/sitemap>/gi) ?? [];
  for (const block of sitemapBlocks) {
    const loc = /<loc\b[^>]*>([\s\S]*?)<\/loc>/i.exec(block)?.[1];
    if (loc) childSitemaps.push(decodeXmlEntities(loc));
  }

  const urlBlocks = xml.match(/<url\b[^>]*>[\s\S]*?<\/url>/gi) ?? [];
  for (const block of urlBlocks) {
    const loc = /<loc\b[^>]*>([\s\S]*?)<\/loc>/i.exec(block)?.[1];
    if (loc) urls.push(decodeXmlEntities(loc));
  }

  return {
    urls: [...new Set(urls)],
    childSitemaps: [...new Set(childSitemaps)],
  };
}

function readTagAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match: RegExpExecArray | null = re.exec(tag);
  while (match !== null) {
    const name = match[1]?.toLowerCase() ?? "";
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (name) attrs[name] = decodeXmlEntities(value);
    match = re.exec(tag);
  }
  return attrs;
}

/** Extract canonical, `<html lang/dir>`, hreflangs, `<title>`, `<h1>`, robots, author links, and JSON-LD scripts from HTML. */
export function extractHtmlPageFacts(html: string): HtmlPageFacts {
  const htmlTag = /<html\b[^>]*>/i.exec(html)?.[0] ?? "";
  const htmlAttrs = htmlTag ? readTagAttributes(htmlTag) : {};

  let canonical: string | null = null;
  const hreflangs: HtmlHreflangLink[] = [];
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const attrs = readTagAttributes(tag);
    const rel = (attrs.rel ?? "").toLowerCase().split(/\s+/);
    if (rel.includes("canonical") && attrs.href && !canonical) {
      canonical = attrs.href.trim();
    }
    if (rel.includes("alternate") && attrs.hreflang && attrs.href) {
      hreflangs.push({ hreflang: attrs.hreflang.trim(), href: attrs.href.trim() });
    }
  }

  let ogImage: string | null = null;
  const robotsTags: string[] = [];
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const attrs = readTagAttributes(tag);
    const prop = (attrs.property ?? "").toLowerCase();
    const name = (attrs.name ?? "").toLowerCase();
    if (prop === "og:image" && attrs.content && !ogImage) {
      ogImage = attrs.content.trim();
    }
    if (name === "robots" && attrs.content) {
      robotsTags.push(attrs.content.trim());
    }
  }
  const robots = robotsTags[0] ?? null;

  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleMatch?.[1] ? toPlainText(titleMatch[1]) : null;

  const h1Match = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  const h1 = h1Match?.[1] ? toPlainText(h1Match[1]) : null;

  const jsonLdScripts: ParsedJsonLdScript[] = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null = scriptRe.exec(html);
  while (scriptMatch !== null) {
    const attrs = readTagAttributes(`<script ${scriptMatch[1] ?? ""}>`);
    if ((attrs.type ?? "").toLowerCase().includes("application/ld+json")) {
      const raw = (scriptMatch[2] ?? "").trim();
      let parsed: unknown | null = null;
      let parseError: string | null = null;
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch (err) {
        parseError = err instanceof Error ? err.message : String(err);
      }
      jsonLdScripts.push({
        id: attrs.id ?? null,
        raw,
        parsed,
        parseError,
      });
    }
    scriptMatch = scriptRe.exec(html);
  }

  const authorLinksSet = new Set<string>();
  const anchorRe = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi;
  let anchorMatch: RegExpExecArray | null = anchorRe.exec(html);
  while (anchorMatch !== null) {
    const href = (anchorMatch[1] ?? anchorMatch[2] ?? "").trim();
    if (/\/resources\/authors\/[^/?#]+/i.test(href)) {
      authorLinksSet.add(href);
    }
    anchorMatch = anchorRe.exec(html);
  }

  let authorByline: string | null = null;
  const authorLinksMatch =
    /<span\b[^>]*>\s*Authors?\s*:\s*<\/span>([\s\S]*?)<\/div>/i.exec(html);
  if (authorLinksMatch?.[1]) {
    const cleaned = toPlainText(authorLinksMatch[1]);
    if (cleaned) authorByline = cleaned;
  } else if (h1Match && typeof h1Match.index === "number") {
    // Fallback: check the article header immediately after <h1> for "Author:" or "By ..."
    const headerSlice = html.slice(
      h1Match.index + h1Match[0].length,
      h1Match.index + h1Match[0].length + 2000,
    );
    const headerBylineMatch =
      /<(?:p|div)\b[^>]*>\s*(?:Authors?\s*:|By)\s+([\s\S]*?)<\/(?:p|div)>/i.exec(
        headerSlice,
      );
    if (headerBylineMatch?.[1]) {
      const cleaned = toPlainText(headerBylineMatch[1]);
      if (cleaned) authorByline = cleaned;
    }
  }

  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html);
  const plainBodyText = toPlainText(bodyMatch?.[1] ?? html);

  return {
    canonical,
    htmlLang: htmlAttrs.lang ?? null,
    htmlDir: htmlAttrs.dir ?? null,
    hreflangs,
    title,
    h1,
    ogImage,
    robots,
    robotsTags,
    authorByline,
    plainBodyText,
    authorLinks: [...authorLinksSet],
    jsonLdScripts,
  };
}

function extractGraphNodes(doc: unknown): JsonLd[] {
  if (!isRecord(doc)) return [];
  const graph = doc["@graph"];
  if (Array.isArray(graph)) {
    return graph.filter(isRecord);
  }
  return typeof doc["@type"] === "string" || Array.isArray(doc["@type"]) ? [doc] : [];
}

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

function collectTypedObjects(
  value: unknown,
  out: Array<{ readonly obj: JsonLd; readonly inline: boolean }>,
  isRootNode: boolean,
): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectTypedObjects(item, out, false);
    }
    return;
  }
  if (!isRecord(value)) return;
  if (typeof value["@type"] === "string" || Array.isArray(value["@type"])) {
    out.push({ obj: value, inline: !isRootNode });
  }
  for (const [key, child] of Object.entries(value)) {
    if (key === "@context") continue;
    collectTypedObjects(child, out, false);
  }
}

function collectIdRefs(
  value: unknown,
  out: Array<{ readonly id: string; readonly parentType: string; readonly field: string }>,
  parentType: string,
  field: string,
): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectIdRefs(item, out, parentType, field);
    }
    return;
  }
  if (!isRecord(value)) return;
  const keys = Object.keys(value);
  if (keys.length === 1 && keys[0] === "@id" && typeof value["@id"] === "string") {
    out.push({ id: value["@id"], parentType, field });
    return;
  }
  const currentType = typeof value["@type"] === "string" ? value["@type"] : parentType;
  for (const [key, child] of Object.entries(value)) {
    if (key === "@context") continue;
    collectIdRefs(child, out, currentType, key);
  }
}

function normalizeForMatch(text: string): string {
  return toPlainText(text).toLowerCase().replace(/\s+/g, " ").trim();
}

function parseBylineNames(byline: string): Set<string> {
  return new Set(
    byline
      .split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i)
      .map((part) => normalizeForMatch(part))
      .filter(Boolean),
  );
}

function classifyFaqSetKey(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (/^\/(?:(?:ae|ar|au|ca|fr|nl|ph|pl|sa|sg|th|tr|uk|us|za))?$/i.test(clean)) return "home";
  if (/\/pricing$/i.test(clean)) return "pricing";
  if (/\/contact-us$/i.test(clean)) return "contact";
  if (/\/frequently-asked-questions$/i.test(clean)) return "faqHub";
  return null;
}

function isRegionalPath(pathname: string): boolean {
  return /^\/(ae|ar|au|ca|fr|nl|ph|pl|sa|sg|th|tr|uk|us|za)(?:\/|$)/i.test(pathname);
}

function extractQuestionsFromNodes(nodes: readonly JsonLd[]): Array<{ readonly name: string; readonly answer: string }> {
  const questions: Array<{ name: string; answer: string }> = [];
  for (const node of nodes) {
    if (!typesOf(node).includes("FAQPage")) continue;
    const mainEntity = node.mainEntity;
    if (!Array.isArray(mainEntity)) continue;
    for (const q of mainEntity) {
      if (!isRecord(q)) continue;
      const name = stringProp(q, "name") ?? "";
      const accepted = isRecord(q.acceptedAnswer) ? stringProp(q.acceptedAnswer, "text") ?? "" : "";
      if (name) questions.push({ name, answer: accepted });
    }
  }
  return questions;
}

function buildFaqFingerprint(questions: ReadonlyArray<{ readonly name: string; readonly answer: string }>): string | null {
  if (questions.length === 0) return null;
  return questions
    .map((q) => `${normalizeForMatch(q.name)}::${normalizeForMatch(q.answer)}`)
    .join("|");
}

function canonicalIdBaseOf(canonical: string): string {
  const clean = canonical.trim().split("#")[0] ?? canonical.trim();
  try {
    const parsed = new URL(clean);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      return `${parsed.origin}/`;
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return clean;
  }
}

function urlsMatchCanonical(a: string | undefined, b: string): boolean {
  if (!a) return false;
  const normalize = (url: string): string => {
    try {
      const parsed = new URL(url);
      const path = parsed.pathname.replace(/\/+$/, "");
      return `${parsed.origin}${path}`;
    } catch {
      return url.replace(/\/+$/, "");
    }
  };
  return normalize(a) === normalize(b);
}

function pathnameOf(url: string): string {
  try {
    return new URL(url).pathname || "/";
  } catch {
    return "/";
  }
}

function resolveEffectiveRobotsTags(
  robotsTags: readonly string[],
  ignorePreviewNoindexGuard: boolean,
): readonly string[] {
  if (!ignorePreviewNoindexGuard) return robotsTags;
  // app/layout.tsx injects a single host-level `<meta name="robots" content="noindex, nofollow" />`
  // on non-production hosts (localhost / preview deploys). When evaluating a preview deploy, strip
  // that one leading host-guard tag if a page-level robots tag also exists so real page-level
  // `index, follow` vs `noindex, follow` directives are checked accurately.
  if (robotsTags.length >= 2) {
    const firstNorm = (robotsTags[0] ?? "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    if (firstNorm === "noindex, nofollow" || firstNorm === "noindex,nofollow") {
      return robotsTags.slice(1);
    }
  }
  return robotsTags;
}

/**
 * Run all A10 live checks against a single fetched HTML page.
 * Pure function — never makes network requests.
 */
export function analyzeLivePage(input: {
  readonly url: string;
  readonly status: number;
  readonly html: string;
  readonly siteOrigin: string;
  readonly globalFaqFingerprints?: ReadonlyMap<string, string>;
  /** True when the HTTP client had to follow a redirect to reach this URL (spec check 12). */
  readonly redirected?: boolean;
  /** Strip the single non-production host-guard `noindex, nofollow` tag emitted by `app/layout.tsx`. */
  readonly ignorePreviewNoindexGuard?: boolean;
  /** Enforce that production pages emit exactly one `<meta name="robots">` tag. */
  readonly strictSingleRobots?: boolean;
}): LivePageCheckResult {
  const issues: LiveCheckIssue[] = [];
  const facts = extractHtmlPageFacts(input.html);
  const effectiveRobotsTags = resolveEffectiveRobotsTags(
    facts.robotsTags,
    input.ignorePreviewNoindexGuard === true,
  );
  const ids = new SchemaIds(input.siteOrigin);
  const rootSiteWideIds = new Set([ids.organization(), ids.website()]);
  const sharedGlobalIds = new Set([ids.organization(), ids.website(), ids.product()]);

  const fail = (check: string, message: string): void => {
    issues.push({ check, severity: "error", message });
  };
  const warn = (check: string, message: string): void => {
    issues.push({ check, severity: "warn", message });
  };

  if (input.status !== 200) {
    fail("http-status", `Expected HTTP 200, received ${String(input.status)}`);
  }
  if (input.redirected === true) {
    fail("sitemap-redirect", `URL ${input.url} redirected instead of answering HTTP 200 directly (spec check 12)`);
  }

  const canonical = facts.canonical ?? input.url;
  if (!facts.canonical) {
    fail("canonical", "Missing <link rel=\"canonical\"> tag");
  }

  // Parse all JSON-LD scripts
  const parsedGraphs: Array<{ readonly id: string | null; readonly nodes: readonly JsonLd[] }> = [];
  for (const script of facts.jsonLdScripts) {
    if (script.parseError !== null) {
      fail("json-ld-parse", `Invalid JSON-LD in script#${script.id ?? "unnamed"}: ${script.parseError}`);
      continue;
    }
    parsedGraphs.push({ id: script.id, nodes: extractGraphNodes(script.parsed) });
  }

  const allNodes = parsedGraphs.flatMap((g) => g.nodes);
  const rootScripts = parsedGraphs.filter(
    (g) =>
      g.id === "organization-ldjson" ||
      g.nodes.some((n) => stringProp(n, "@id") === ids.organization() || stringProp(n, "@id") === ids.website()),
  );
  const pageScripts = parsedGraphs.filter((g) => !rootScripts.includes(g));
  const rootNodes = rootScripts.flatMap((g) => g.nodes);
  const pageNodes = pageScripts.flatMap((g) => g.nodes);

  // 1. Root site graph checks
  const orgNodes = rootNodes.filter((n) => typesOf(n).includes("Organization") && stringProp(n, "@id") === ids.organization());
  const webSiteNodes = rootNodes.filter((n) => typesOf(n).includes("WebSite") && stringProp(n, "@id") === ids.website());
  if (orgNodes.length !== 1 || webSiteNodes.length !== 1) {
    fail(
      "site-nodes",
      `Expected exactly 1 site Organization and 1 WebSite in root script, found ${String(orgNodes.length)} Organization and ${String(webSiteNodes.length)} WebSite`,
    );
  }
  for (const node of pageNodes) {
    const id = stringProp(node, "@id") ?? "";
    const types = typesOf(node);
    if (types.includes("WebSite") || id === ids.organization() || id === ids.website()) {
      fail("site-nodes", `Site-wide node ${types.join("/")} (${id}) leaked into page graph`);
    }
  }

  // 2. Unique @ids across entire page
  const byId = new Map<string, string>();
  for (const node of allNodes) {
    const id = stringProp(node, "@id");
    if (!id) continue;
    const serialized = stableStringify(node);
    const prev = byId.get(id);
    if (prev !== undefined && prev !== serialized) {
      fail("unique-ids", `Conflicting duplicate @id "${id}"`);
    }
    byId.set(id, serialized);
  }

  // 3. References resolve on page or to site-wide IDs
  const definedIds = new Set<string>([...byId.keys(), ...rootSiteWideIds]);
  const refs: Array<{ readonly id: string; readonly parentType: string; readonly field: string }> = [];
  for (const node of allNodes) {
    collectIdRefs(node, refs, typesOf(node)[0] ?? "node", "");
  }
  for (const ref of refs) {
    if (definedIds.has(ref.id)) continue;
    const isCategoryPartOf =
      ref.parentType === "BlogPosting" &&
      ref.field === "isPartOf" &&
      ref.id.startsWith(`${ids.root}/`) &&
      ref.id.endsWith("#webpage");
    const isManualAboutProduct =
      ref.parentType === "TechArticle" &&
      ref.field === "about" &&
      ref.id === ids.product();
    if (!isCategoryPartOf && !isManualAboutProduct) {
      fail("references", `Unresolved @id reference "${ref.id}" on ${ref.parentType}.${ref.field}`);
    }
  }

  // 4. Banned types & properties + AttributeTree spec coverage + Image URLs + Dates + Numbers
  const pagePath = pathnameOf(canonical);
  let hasOffers = false;

  for (const node of allNodes) {
    const typedObjects: Array<{ readonly obj: JsonLd; readonly inline: boolean }> = [];
    collectTypedObjects(node, typedObjects, true);

    for (const { obj, inline } of typedObjects) {
      const objTypes = typesOf(obj);
      const typeName = objTypes[0] ?? "";

      for (const t of objTypes) {
        if (BANNED_TYPES.includes(t)) {
          fail("banned", `Banned @type "${t}" printed`);
        }
      }

      const bannedProps = bannedPropertiesFor(obj);
      for (const prop of bannedProps) {
        if (prop in obj) {
          fail("banned", `Banned property "${typeName}.${prop}" printed`);
        }
      }

      if (typeName === "Person" && (stringProp(obj, "name") ?? "").toLowerCase() === FALLBACK_PERSON_NAME.toLowerCase()) {
        fail("banned", `Fallback Person named "${FALLBACK_PERSON_NAME}" is banned`);
      }

      // AttributeTree coverage
      const specNames = NODE_TYPE_TO_SPEC_NAMES[typeName];
      const inlineAllowed = inline ? INLINE_CHILD_ALLOWED_PROPS[typeName] : undefined;
      const allowedProps = new Set<string>(["@type"]);
      if (inlineAllowed) {
        for (const p of inlineAllowed) allowedProps.add(p);
      } else if (specNames) {
        for (const p of allowedPropertiesForSpecNodes(specNames)) allowedProps.add(p);
      }
      if (allowedProps.size > 1) {
        for (const key of Object.keys(obj)) {
          if (key === "@type") continue;
          if (!allowedProps.has(key)) {
            fail("spec-coverage", `Property "${typeName}.${key}" is not allowed by ATTRIBUTE_TREE`);
          }
        }
      }

      // Image URLs (S8)
      const imageVal = obj.image;
      if (typeof imageVal === "string") {
        if (!absoluteUrl.safeParse(imageVal).success || imageVal.includes("/placeholder-image.jpg")) {
          fail("images", `Invalid image URL "${imageVal}" on ${typeName}`);
        }
      }
      if (typeName === "ImageObject") {
        const imgUrl = stringProp(obj, "url");
        if (!imgUrl || !absoluteUrl.safeParse(imgUrl).success || imgUrl.includes("/placeholder-image.jpg")) {
          fail("images", `Invalid ImageObject.url "${imgUrl ?? ""}"`);
        }
      }

      // Dates (D16 / N23 / v8)
      for (const dateField of ["dateCreated", "datePublished", "dateModified"] as const) {
        const val = stringProp(obj, dateField);
        if (val !== undefined && !isoDate.safeParse(val).success) {
          fail("dates", `Invalid ISO date on ${typeName}.${dateField}: "${val}"`);
        }
      }

      // Language tag validity (A9 / S3)
      const langVal = stringProp(obj, "inLanguage");
      if (langVal !== undefined) {
        if (!languageTag.safeParse(langVal).success || BARE_COUNTRY_CODES.includes(langVal.toLowerCase())) {
          fail("language", `Invalid or bare-country inLanguage "${langVal}" on ${typeName}`);
        }
      }

      // Product node placement (D2)
      if (typeName === "SoftwareApplication") {
        const id = stringProp(obj, "@id");
        if (id !== ids.product()) {
          fail("product-node", `SoftwareApplication @id must be "${ids.product()}", got "${id ?? ""}"`);
        }
        if (!PRODUCT_ALLOWED_PATH_RE.test(pagePath)) {
          fail("product-node", `SoftwareApplication printed on disallowed path "${pagePath}"`);
        }
      }

      // Offers format (A8)
      if (typeName === "AggregateOffer") {
        hasOffers = true;
        const lowPrice = stringProp(obj, "lowPrice");
        const highPrice = stringProp(obj, "highPrice");
        const currency = stringProp(obj, "priceCurrency");
        const offerCount = obj.offerCount;
        const offers = Array.isArray(obj.offers) ? obj.offers.filter(isRecord) : [];

        if (!lowPrice || !priceString.safeParse(lowPrice).success) {
          fail("offers", `Invalid AggregateOffer.lowPrice "${lowPrice ?? ""}"`);
        }
        if (!highPrice || !priceString.safeParse(highPrice).success) {
          fail("offers", `Invalid AggregateOffer.highPrice "${highPrice ?? ""}"`);
        }
        if (!currency || !currencyCode.safeParse(currency).success) {
          fail("offers", `Invalid AggregateOffer.priceCurrency "${currency ?? ""}"`);
        }
        if (typeof offerCount !== "number" || offerCount !== offers.length) {
          fail("offers", `AggregateOffer.offerCount (${String(offerCount)}) !== offers.length (${String(offers.length)})`);
        }
        const offerPrices = offers
          .map((o) => Number(stringProp(o, "price") ?? "NaN"))
          .filter((n) => Number.isFinite(n));
        if (offerPrices.length > 0 && highPrice !== undefined) {
          const maxOffer = Math.max(...offerPrices);
          if (Number(highPrice) !== maxOffer) {
            fail("offers", `AggregateOffer.highPrice (${highPrice}) !== highest Offer price (${String(maxOffer)})`);
          }
        }
      }
      if (typeName === "Offer" || typeName === "UnitPriceSpecification") {
        const price = stringProp(obj, "price");
        const currency = stringProp(obj, "priceCurrency");
        if (!price || !priceString.safeParse(price).success) {
          fail("offers", `Invalid ${typeName}.price "${price ?? ""}"`);
        }
        if (!currency || !currencyCode.safeParse(currency).success) {
          fail("offers", `Invalid ${typeName}.priceCurrency "${currency ?? ""}"`);
        }
      }
    }
  }

  // 5. Canonical prefix on page-specific @ids and page url
  const canonicalIdBase = canonicalIdBaseOf(canonical);
  const pageNode = pageNodes.find((n) => (stringProp(n, "@id") ?? "").endsWith("#webpage"));
  if (pageNode) {
    const pageUrl = stringProp(pageNode, "url");
    if (!urlsMatchCanonical(pageUrl, canonical)) {
      fail("canonical", `Page node url "${pageUrl ?? ""}" does not match <link rel="canonical"> "${canonical}"`);
    }
    const pageId = stringProp(pageNode, "@id") ?? "";
    if (!pageId.startsWith(`${canonicalIdBase}#`)) {
      fail("canonical", `Page node @id "${pageId}" does not start with canonical "${canonicalIdBase}"`);
    }

    // WebPage.name === <title>
    const pageName = stringProp(pageNode, "name");
    if (facts.title && pageName && normalizeForMatch(pageName) !== normalizeForMatch(facts.title)) {
      fail("title", `WebPage.name ("${pageName}") does not match <title> ("${facts.title}")`);
    }

    // Production single-robots check + og:image & primaryImageOfPage parity on indexable pages (Q1 / E4)
    if (input.strictSingleRobots === true && effectiveRobotsTags.length !== 1) {
      fail(
        "robots-count",
        `Expected exactly 1 <meta name="robots"> tag on production page, found ${String(effectiveRobotsTags.length)} (${effectiveRobotsTags.join(" | ") || "none"})`,
      );
    }
    const lowerRobotsTags = effectiveRobotsTags.map((t) => t.toLowerCase());
    const hasNoindexTag = lowerRobotsTags.some((t) => t.includes("noindex"));
    const hasExplicitIndexTag = lowerRobotsTags.some(
      (t) => /\bindex\b/.test(t) && !t.includes("noindex"),
    );
    const isPageNoIndex = hasNoindexTag && !hasExplicitIndexTag;
    if (isPageNoIndex) {
      fail(
        "noindex-schema",
        `Page carries noindex robots directive but printed page schema (${stringProp(pageNode, "@id") ?? "#webpage"})`,
      );
    } else {
      const primaryImgObj = pageNode.primaryImageOfPage;
      const primaryImageUrl = isRecord(primaryImgObj)
        ? stringProp(primaryImgObj, "url")
        : stringProp(pageNode, "primaryImageOfPage");
      if (primaryImageUrl && !facts.ogImage) {
        fail("og-image", 'Missing <meta property="og:image"> on indexable page');
      } else if (facts.ogImage && !primaryImageUrl) {
        fail(
          "og-image",
          'Missing WebPage.primaryImageOfPage on indexable page with <meta property="og:image">',
        );
      } else if (facts.ogImage && primaryImageUrl) {
        const resolvedOgImage = facts.ogImage.startsWith("/")
          ? `${ids.root}${facts.ogImage}`
          : facts.ogImage;
        if (resolvedOgImage !== primaryImageUrl) {
          fail(
            "og-image",
            `<meta property="og:image"> ("${resolvedOgImage}") does not match WebPage.primaryImageOfPage.url ("${primaryImageUrl}")`,
          );
        }
      }
    }

    // inLanguage vs <html lang> and self-hreflang
    const pageLang = stringProp(pageNode, "inLanguage");
    if (pageLang && facts.htmlLang && pageLang.toLowerCase() !== facts.htmlLang.toLowerCase()) {
      const sameFamily =
        pageLang.split("-")[0]?.toLowerCase() === facts.htmlLang.split("-")[0]?.toLowerCase();
      if (sameFamily) {
        fail("language", `inLanguage "${pageLang}" disagrees with <html lang="${facts.htmlLang}">`);
      } else {
        warn(
          "language-fallback",
          `inLanguage "${pageLang}" differs from <html lang="${facts.htmlLang}"> (CMS fallback / missing translation, N23)`,
        );
      }
    }

    if (pageLang && !D11_MANUAL_HREFLANG_EXCEPTION_PATHS.has(pagePath.toLowerCase())) {
      const selfHreflang = facts.hreflangs.find(
        (h) => h.href.replace(/\/+$/, "") === canonical.replace(/\/+$/, "") && h.hreflang.toLowerCase() !== "x-default",
      );
      if (
        selfHreflang &&
        selfHreflang.hreflang.toLowerCase() !== pageLang.toLowerCase() &&
        selfHreflang.hreflang.split("-")[0]?.toLowerCase() === pageLang.split("-")[0]?.toLowerCase()
      ) {
        fail(
          "hreflang",
          `inLanguage "${pageLang}" does not match self hreflang "${selfHreflang.hreflang}"`,
        );
      }
    }
  }

  for (const node of pageNodes) {
    const id = stringProp(node, "@id") ?? "";
    if (!id || sharedGlobalIds.has(id)) continue;
    const isAuthorEntity =
      (typesOf(node).includes("Person") || typesOf(node).includes("Organization")) &&
      (id.endsWith("#person") || id.endsWith("#organization"));
    if (!isAuthorEntity && !id.startsWith(`${canonicalIdBase}#`)) {
      fail("canonical", `Page part @id "${id}" does not start with canonical "${canonicalIdBase}"`);
    }
  }

  // 6. Breadcrumb last item & visible plain-text labels check
  const breadcrumbNode = pageNodes.find((n) => typesOf(n).includes("BreadcrumbList"));
  if (breadcrumbNode && Array.isArray(breadcrumbNode.itemListElement)) {
    const items = breadcrumbNode.itemListElement.filter(isRecord);
    if (items.length > 0) {
      const last = items[items.length - 1];
      const lastItemUrl = last ? stringProp(last, "item") : undefined;
      if (!urlsMatchCanonical(lastItemUrl, canonical)) {
        fail("breadcrumb", `Breadcrumb last item "${lastItemUrl ?? ""}" !== canonical "${canonical}"`);
      }
      for (let i = 0; i < items.length; i += 1) {
        if (items[i]?.position !== i + 1) {
          fail("breadcrumb", `Breadcrumb item ${String(i)} has position ${String(items[i]?.position)}, expected ${String(i + 1)}`);
        }
        const label = stringProp(items[i] ?? {}, "name");
        if (!label) {
          fail("breadcrumb", `Breadcrumb item ${String(i + 1)} has empty label`);
        } else if (toPlainText(label) !== label.trim()) {
          fail("breadcrumb", `Breadcrumb item ${String(i + 1)} label contains raw markup: "${label}"`);
        }
      }
    }
  }

  // 7. Headline === H1 & author === visible byline on Article, BlogPosting, TechArticle, Features ItemList
  const articleNode = pageNodes.find((n) => {
    const t = typesOf(n);
    return t.includes("BlogPosting") || t.includes("Article") || t.includes("TechArticle");
  });
  if (articleNode && facts.h1) {
    const headline = stringProp(articleNode, "headline");
    if (headline && normalizeForMatch(headline) !== normalizeForMatch(facts.h1)) {
      fail("h1", `${typesOf(articleNode)[0] ?? "Article"}.headline ("${headline}") !== <h1> ("${facts.h1}")`);
    }
  }

  const normalizedBody = facts.plainBodyText.toLowerCase();

  if (articleNode) {
    const articleType = typesOf(articleNode)[0] ?? "Article";
    if (articleType === "BlogPosting" || articleType === "Article") {
      const rawAuthorEntries = Array.isArray(articleNode.author)
        ? articleNode.author
        : articleNode.author !== undefined
          ? [articleNode.author]
          : [];
      const authorRecords = rawAuthorEntries.filter(isRecord);

      const isOnlySiteOrganization =
        authorRecords.length === 1 &&
        stringProp(authorRecords[0] ?? {}, "@id") === ids.organization() &&
        !stringProp(authorRecords[0] ?? {}, "name");

      if (isOnlySiteOrganization) {
        // When author is #organization, the visible byline must be strictly {"pinegen ai"} or missing.
        if (facts.authorByline !== null) {
          const bylineNameSet = parseBylineNames(facts.authorByline);
          const expectedOrg = normalizeForMatch("PineGen AI");
          if (bylineNameSet.size !== 1 || !bylineNameSet.has(expectedOrg)) {
            fail(
              "author-byline",
              `${articleType}.author is #organization, so visible byline must be "PineGen AI" or missing; got "${facts.authorByline}"`,
            );
          }
        }
      } else if (authorRecords.length > 0) {
        const schemaNameSet = new Set<string>();
        for (const rec of authorRecords) {
          const recName = stringProp(rec, "name");
          if (recName) {
            const norm = normalizeForMatch(recName);
            if (norm) schemaNameSet.add(norm);
          } else if (stringProp(rec, "@id") === ids.organization()) {
            schemaNameSet.add(normalizeForMatch("PineGen AI"));
          }
        }

        if (schemaNameSet.size > 0) {
          if (facts.authorByline !== null) {
            const bylineNameSet = parseBylineNames(facts.authorByline);
            const missingFromByline = [...schemaNameSet].filter(
              (name) => !bylineNameSet.has(name),
            );
            const missingFromSchema = [...bylineNameSet].filter(
              (name) => !schemaNameSet.has(name),
            );
            if (
              missingFromByline.length > 0 ||
              missingFromSchema.length > 0
            ) {
              const details: string[] = [];
              if (missingFromByline.length > 0) {
                details.push(
                  `in schema but not byline: [${missingFromByline.join(", ")}]`,
                );
              }
              if (missingFromSchema.length > 0) {
                details.push(
                  `in byline but not schema: [${missingFromSchema.join(", ")}]`,
                );
              }
              fail(
                "author-byline",
                `${articleType}.author names [${[...schemaNameSet].join(", ")}] do not match visible byline [${[...bylineNameSet].join(", ")}] (${details.join("; ")})`,
              );
            }
          } else {
            fail(
              "author-byline",
              `${articleType}.author names [${[...schemaNameSet].join(", ")}] present in schema, but no visible byline was found on the page`,
            );
          }
        }
      } else if (facts.authorByline !== null) {
        fail(
          "author-byline",
          `Visible byline "${facts.authorByline}" present on page, but ${articleType}.author is missing from schema`,
        );
      }
    }
  }

  const featuresList = pageNodes.find((n) => (stringProp(n, "@id") ?? "").endsWith("#features-list"));
  if (featuresList) {
    if (facts.h1) {
      const listName = stringProp(featuresList, "name");
      if (listName && normalizeForMatch(listName) !== normalizeForMatch(facts.h1)) {
        fail("h1", `Features ItemList.name ("${listName}") !== <h1> ("${facts.h1}")`);
      }
    }
    const listItems = Array.isArray(featuresList.itemListElement)
      ? featuresList.itemListElement.filter(isRecord)
      : [];
    const itemNames = listItems
      .map((item) => stringProp(item, "name") ?? "")
      .filter((name) => name.length > 0);
    for (const name of itemNames) {
      if (!normalizedBody.includes(normalizeForMatch(name))) {
        fail("features-list", `Features ItemList item "${name}" not found in server HTML`);
      }
    }
    const productNode = pageNodes.find((n) => typesOf(n).includes("SoftwareApplication"));
    if (productNode && Array.isArray(productNode.featureList)) {
      const featureListNames = productNode.featureList.filter((v): v is string => typeof v === "string");
      if (
        featureListNames.length !== itemNames.length ||
        featureListNames.some((name, idx) => normalizeForMatch(name) !== normalizeForMatch(itemNames[idx] ?? ""))
      ) {
        fail(
          "features-list",
          `SoftwareApplication.featureList (${String(featureListNames.length)} items) does not match #features-list order/count (${String(itemNames.length)} items)`,
        );
      }
    }
  }

  // 8. Visible FAQ & D3 owner check
  const questions = extractQuestionsFromNodes(pageNodes);
  for (const q of questions) {
    const needle = normalizeForMatch(q.name);
    if (needle && !normalizedBody.includes(needle)) {
      fail("faq-visible", `FAQ Question "${q.name}" not found in server HTML`);
    }
  }

  const faqSetKey = classifyFaqSetKey(pagePath);
  const faqFingerprint = buildFaqFingerprint(questions);
  if (
    faqSetKey &&
    faqFingerprint &&
    isRegionalPath(pagePath) &&
    input.globalFaqFingerprints?.get(faqSetKey) === faqFingerprint
  ) {
    fail(
      "faq-owner",
      `Regional ${faqSetKey} page repeats global English FAQ set (violates D3 owner rule)`,
    );
  }

  // 9. Sitemap author indexability (D15)
  if (/^\/resources\/authors\/[^/?#]+$/i.test(pagePath)) {
    const lowerTags = effectiveRobotsTags.map((t) => t.toLowerCase());
    const hasNoindex = lowerTags.some((t) => t.includes("noindex"));
    const hasExplicitIndex = lowerTags.some((t) => /\bindex\b/.test(t) && !t.includes("noindex"));
    if (hasNoindex && !hasExplicitIndex) {
      fail("author-indexable", `Sitemap author page ${pagePath} carries noindex robots directive (D15)`);
    } else if (hasNoindex && hasExplicitIndex) {
      warn(
        "author-indexable-preview",
        `Author page ${pagePath} emits page-level index alongside host-level non-production noindex guard`,
      );
    }
    if (!pageNodes.some((n) => typesOf(n).includes("ProfilePage"))) {
      fail("author-schema", `Author page ${pagePath} is missing ProfilePage schema`);
    }
  }

  return {
    url: input.url,
    status: input.status,
    canonical: facts.canonical,
    issues,
    faqSetKey,
    faqFingerprint,
    authorLinks: facts.authorLinks,
    hasOffers,
  };
}

/** Verify a not-found URL answers HTTP 404 (D12) and prints NO page schema (`#schema-page` or any `#webpage` / article / profile / collection node). */
export function checkNotFoundPage(input: {
  readonly url: string;
  readonly status: number;
  readonly html: string;
  readonly siteOrigin: string;
}): LivePageCheckResult {
  const issues: LiveCheckIssue[] = [];
  const facts = extractHtmlPageFacts(input.html);
  const ids = new SchemaIds(input.siteOrigin);

  if (input.status !== 404) {
    issues.push({
      check: "not-found-status",
      severity: "error",
      message: `Expected HTTP 404 on not-found page, received ${String(input.status)} (D12)`,
    });
  }

  for (const script of facts.jsonLdScripts) {
    if (script.parseError !== null) {
      issues.push({
        check: "not-found",
        severity: "error",
        message: `Invalid JSON-LD on not-found page: ${script.parseError}`,
      });
      continue;
    }
    const nodes = extractGraphNodes(script.parsed);
    const leaked = nodes.filter((n) => {
      const id = stringProp(n, "@id") ?? "";
      return id !== ids.organization() && id !== ids.website();
    });
    if (leaked.length > 0) {
      issues.push({
        check: "not-found",
        severity: "error",
        message: `Not-found page printed page schema nodes: ${leaked.map((n) => typesOf(n)[0] ?? "unknown").join(", ")}`,
      });
    }
  }

  return {
    url: input.url,
    status: input.status,
    canonical: facts.canonical,
    issues,
    faqSetKey: null,
    faqFingerprint: null,
    authorLinks: [],
    hasOffers: false,
  };
}

/** Render the Markdown report written to `schema-live-report.md` (spec: Phase 9 step 3). */
export function formatLiveCheckMarkdownReport(summary: LiveCheckRunSummary): string {
  const allChecks = [
    ...summary.results,
    ...summary.notFoundResults,
    ...summary.authorLinkResults,
  ];
  const failedPages = allChecks.filter((r) => r.issues.some((i) => i.severity === "error"));
  const warnPages = allChecks.filter(
    (r) => !r.issues.some((i) => i.severity === "error") && r.issues.some((i) => i.severity === "warn"),
  );
  const passedPages = allChecks.length - failedPages.length;
  const offerPages = summary.results.filter((r) => r.hasOffers);

  const countsByCheck = new Map<string, { errors: number; warnings: number }>();
  for (const res of allChecks) {
    for (const issue of res.issues) {
      const prev = countsByCheck.get(issue.check) ?? { errors: 0, warnings: 0 };
      if (issue.severity === "error") prev.errors += 1;
      else prev.warnings += 1;
      countsByCheck.set(issue.check, prev);
    }
  }

  const lines: string[] = [
    "# PineGen AI · Live Schema Check Report",
    "",
    `- **Sitemap:** ${summary.sitemapUrl}`,
    `- **Generated:** ${summary.generatedAt}`,
    `- **Sitemap URLs checked:** ${String(summary.totalUrls)}`,
    `- **Not-found probes checked:** ${String(summary.notFoundResults.length)}`,
    `- **Post author links verified:** ${String(summary.authorLinkResults.length)}`,
    `- **Passed:** ${String(passedPages)} / ${String(allChecks.length)}`,
    `- **Failed:** ${String(failedPages.length)}`,
    `- **Warnings (missing translations / advisory):** ${String(warnPages.length)}`,
    "",
    "## Check Summary",
    "",
  ];

  if (countsByCheck.size === 0) {
    lines.push("All automated A10 checks passed with 0 errors and 0 warnings.");
  } else {
    lines.push("| Check | Errors | Warnings |");
    lines.push("|---|---:|---:|");
    for (const [check, counts] of [...countsByCheck.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      lines.push(`| \`${check}\` | ${String(counts.errors)} | ${String(counts.warnings)} |`);
    }
  }

  lines.push("", "## Failures", "");
  if (failedPages.length === 0) {
    lines.push("None.");
  } else {
    for (const page of failedPages) {
      lines.push(`### ${page.url} (HTTP ${String(page.status)})`);
      for (const issue of page.issues.filter((i) => i.severity === "error")) {
        lines.push(`- **[\`${issue.check}\`]** ${issue.message}`);
      }
      lines.push("");
    }
  }

  if (warnPages.length > 0) {
    lines.push("## Warnings", "");
    for (const page of warnPages) {
      for (const issue of page.issues.filter((i) => i.severity === "warn")) {
        lines.push(`- ${page.url} — **[\`${issue.check}\`]** ${issue.message}`);
      }
    }
    lines.push("");
  }

  lines.push("## Manual Checks", "");
  lines.push(
    "- **Offer prices vs rendered price cards (manual):** Price cards render client-side in the browser, so compare the visible Basic/Pro/Business monthly & yearly card numbers against the `AggregateOffer` / `Offer` JSON-LD values in a browser on Home and Pricing routes across all 16 regions.",
  );
  if (offerPages.length > 0) {
    lines.push(`  - Pages emitting \`AggregateOffer\` in this run (${String(offerPages.length)}): ${offerPages.map((p) => p.url).join(", ")}`);
  }
  lines.push("");

  return lines.join("\n");
}
