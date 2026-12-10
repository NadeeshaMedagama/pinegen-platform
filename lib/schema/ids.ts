export const SCHEMA_BRAND_NAME = "PineGen AI";

/** Removes a #fragment from a URL. */
function stripHash(url: string): string {
  const index = url.indexOf("#");
  return index === -1 ? url : url.slice(0, index);
}

/**
 * Sanitize a CMS/Strapi question id into a URL-fragment-safe token (spec: v8 · Q5).
 */
export function sanitizeQuestionIdKey(rawId: unknown): string | undefined {
  if (rawId === undefined || rawId === null) return undefined;
  if (typeof rawId !== "string" && typeof rawId !== "number") return undefined;
  const cleaned = String(rawId)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || undefined;
}

/**
 * Deterministic 32-bit FNV-1a 8-char hex hash of a question's normalized lowercase plain text.
 * Used as the fallback question `@id` suffix when no CMS question `id` is present (spec: v8 · Q5).
 */
export function hashQuestionText(question: string): string {
  const normalized = question.trim().toLowerCase().replace(/\s+/g, " ");
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Resolve the `{canonical}#faq-question-{key}` key for an FAQ item:
 * uses the CMS question `id` when present, falling back to `hashQuestionText(item.question)` (spec: v8 · Q5).
 */
export function resolveQuestionIdKey(item: {
  readonly id?: unknown;
  readonly question: string;
}): string {
  return sanitizeQuestionIdKey(item.id) ?? hashQuestionText(item.question);
}

/**
 * Resolve unique question `@id` keys for a list of FAQ items on a single page,
 * disambiguating any duplicate key with a `-{position}` suffix.
 */
export function buildUniqueQuestionIdKeys(
  items: readonly { readonly id?: unknown; readonly question: string }[],
): readonly string[] {
  const used = new Set<string>();
  return items.map((item, index) => {
    const baseKey = resolveQuestionIdKey(item);
    let candidate = baseKey;
    if (used.has(candidate)) {
      candidate = `${baseKey}-${index + 1}`;
    }
    used.add(candidate);
    return candidate;
  });
}

/**
 * Every @id of the schema platform, in one place (spec: A6.2 level tree).
 * Site-wide ids come from the site origin. Page ids take the page's canonical URL: any #fragment is stripped
 * and no double slash is ever produced. Nothing here throws.
 */
export class SchemaIds {
  /** The site origin without a trailing slash, for example https://www.pinegen.ai */
  readonly root: string;

  constructor(siteOrigin: string) {
    this.root = siteOrigin.trim().replace(/\/+$/, "");
  }

  /** An absolute URL on this site: absolute("/help-center/contact-us"), absolute("/") → "https://www.pinegen.ai/". */
  absolute(path = "/"): string {
    const trimmed = path.trim().replace(/^\/+/, "");
    return trimmed === "" ? `${this.root}/` : `${this.root}/${trimmed}`;
  }

  /** spec: Organization.@id */
  organization(): string {
    return `${this.root}/#organization`;
  }

  /** spec: WebSite.@id */
  website(): string {
    return `${this.root}/#website`;
  }

  /** spec: SoftwareApplication.@id · D2 (the one product id) */
  product(): string {
    return `${this.root}/#softwareapplication`;
  }

  /** The three ids a page graph may reference without defining them (A6.2). */
  siteWide(): readonly string[] {
    return [this.organization(), this.website(), this.product()];
  }

  isSiteWide(id: string): boolean {
    return this.siteWide().includes(id);
  }

  /** The canonical URL without any #fragment: the start of every page-specific @id. */
  pageBase(canonicalUrl: string): string {
    return stripHash(canonicalUrl.trim());
  }

  /** spec: WebPage.@id · {canonical}#webpage */
  page(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "webpage");
  }

  /** spec: BreadcrumbList.@id · {canonical}#breadcrumb */
  breadcrumb(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "breadcrumb");
  }

  /** spec: FAQPage.@id (section) · {canonical}#faq */
  faq(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "faq");
  }

  /**
   * spec: Question.@id · {canonical}#faq-question-{key}
   * Accepts a CMS question id, a deterministic question-text hash, or a 1-based position (spec: v8 · Q5).
   */
  question(canonicalUrl: string, key: string | number): string {
    return this.withFragment(canonicalUrl, `faq-question-${key}`);
  }

  /** spec: Article.@id · {canonical}#article */
  article(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "article");
  }

  /** spec: TechArticle.@id · {canonical}#manual */
  manual(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "manual");
  }

  /** spec: ItemList.@id (posts) · {canonical}#itemlist */
  itemList(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "itemlist");
  }

  /** spec: ItemList.@id (features) · {canonical}#features-list */
  featuresList(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "features-list");
  }

  /** spec: AggregateOffer.@id · {canonical}#offers */
  offers(canonicalUrl: string): string {
    return this.withFragment(canonicalUrl, "offers");
  }

  /** spec: Person.@id · {author page}#person */
  person(authorPageUrl: string): string {
    return this.withFragment(authorPageUrl, "person");
  }

  /** The @id of an author that is an Organization · {author page}#organization */
  authorOrganization(authorPageUrl: string): string {
    return this.withFragment(authorPageUrl, "organization");
  }

  private withFragment(url: string, fragment: string): string {
    return `${this.pageBase(url)}#${fragment}`;
  }
}

/**
 * Legacy helper for the old builders (app/lib/schema/aeo.ts and the FAQ graph builders).
 * Kept with the same shape until Phase 9 deletes them.
 */
export function getSchemaIds(baseUrl: string) {
  const ids = new SchemaIds(baseUrl);
  return {
    root: ids.root,
    organizationId: ids.organization(),
    websiteId: ids.website(),
  };
}
