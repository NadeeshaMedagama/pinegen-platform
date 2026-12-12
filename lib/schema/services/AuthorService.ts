/**
 * AuthorService: read-only Phase 3 wrapper around `app/resources/authors/lib/authors.ts`.
 * Preserves Strapi author D8 fields (`image`, `sameAs`, `jobTitle`, `type`: `"Person" | "Organization"`)
 * without ever guessing type from the name, and handles text-only bylines without inventing author pages
 * (spec: A6.5 · D8 · D15 · S21 · N29 · P0-8 · Phase 3 step 4).
 */
import { getAuthorPagePath } from "@/app/lib/resourceRouting";
import {
  fetchAllAuthorsForSiteMap,
  fetchAuthorBySlug,
  resolveAuthorsForMeta,
  type PostAttributesWithAuthors,
} from "@/app/resources/authors/lib/authors";
import getConfig from "@/app/utils/config";
import { isConfiguredOrganizationAuthorSlug } from "@/lib/schema/config/organization";
import { absoluteUrl, isoDate } from "@/lib/schema/core/fields";
import { silentLogger, type SchemaLogger } from "@/lib/schema/core/logger";
import { toPlainText } from "@/lib/schema/core/plainText";
import { requestMemo } from "@/lib/schema/core/requestMemo";
import { SchemaIds } from "@/lib/schema/ids";
import type {
  ArticleAuthor,
  ArticleAuthorInput,
} from "@/lib/schema/nodes/level2-parts/ArticleNode";
import { ImageService } from "@/lib/schema/services/ImageService";
import type {
  AuthorContent,
  AuthorEntityType,
  IAuthorService,
  IImageService,
} from "@/lib/schema/services/interfaces";

export interface AuthorServiceDeps {
  readonly ids?: SchemaIds;
  readonly logger?: SchemaLogger;
  readonly imageService?: IImageService;
  readonly strapiBaseUrl?: string;
  readonly fetchAuthorBySlugFn?: (
    strapiUrl: string,
    slug: string,
  ) => Promise<unknown>;
  readonly fetchAllAuthorsForSiteMapFn?: (
    strapiUrl: string | undefined,
  ) => Promise<readonly unknown[]>;
}

function unwrapAttributes(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  if (
    record.attributes &&
    typeof record.attributes === "object" &&
    !Array.isArray(record.attributes)
  ) {
    return record.attributes as Record<string, unknown>;
  }
  return record;
}

function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Resolve explicit D8 entity type (`"Person" | "Organization"`).
 * Driven by Strapi's `type` field first, falling back to `ORGANIZATION_AUTHOR_SLUGS` when Strapi's
 * field is not yet set (spec: D8 · Q2). Never guesses from the name or substring heuristics.
 */
function parseExplicitAuthorType(
  source: Record<string, unknown>,
  slug?: string,
): AuthorEntityType {
  const candidate =
    nonEmptyString(source.type) ??
    nonEmptyString(source.authorType) ??
    nonEmptyString(source.entityType) ??
    nonEmptyString(source.kind);

  if (candidate) {
    const lower = candidate.toLowerCase();
    if (lower === "organization") return "Organization";
    if (lower === "person") return "Person";
  }
  if (isConfiguredOrganizationAuthorSlug(slug)) {
    return "Organization";
  }
  return "Person";
}

function parseOptionalIsoDate(value: unknown): string | undefined {
  const str = nonEmptyString(value);
  if (!str) return undefined;
  const parsed = isoDate.safeParse(str);
  return parsed.success ? parsed.data : undefined;
}

function parseSameAsLinks(raw: unknown): readonly string[] | undefined {
  const candidates: string[] = [];

  if (typeof raw === "string") {
    for (const part of raw.split(/[\s,]+/)) {
      const trimmed = part.trim();
      if (trimmed) candidates.push(trimmed);
    }
  } else if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) {
        candidates.push(item.trim());
      } else if (item && typeof item === "object" && "url" in item) {
        const url = (item as Record<string, unknown>).url;
        if (typeof url === "string" && url.trim()) {
          candidates.push(url.trim());
        }
      }
    }
  } else if (raw && typeof raw === "object") {
    for (const value of Object.values(raw as Record<string, unknown>)) {
      if (typeof value === "string" && value.trim()) {
        candidates.push(value.trim());
      }
    }
  }

  const valid = candidates.filter((url) => absoluteUrl.safeParse(url).success);
  const deduped = [...new Set(valid)];
  return deduped.length > 0 ? deduped : undefined;
}

function hasStrapiRelationAuthor(attrs: Record<string, unknown>): boolean {
  if (Array.isArray(attrs.metaauthors) && attrs.metaauthors.length > 0) {
    return true;
  }
  const rel = attrs.authors;
  if (Array.isArray(rel) && rel.length > 0) {
    return true;
  }
  if (rel && typeof rel === "object" && "data" in rel) {
    const data = (rel as { data?: unknown }).data;
    if (Array.isArray(data) && data.length > 0) return true;
  }
  return false;
}

function allRelationRawBySlug(
  attrs: Record<string, unknown>,
): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>();
  const collect = (items: readonly unknown[]): void => {
    for (const item of items) {
      const record = unwrapAttributes(item);
      if (!record) continue;
      const slug = String(record.slug ?? "").trim().toLowerCase();
      if (slug && !map.has(slug)) {
        map.set(slug, record);
      }
    }
  };

  if (Array.isArray(attrs.metaauthors) && attrs.metaauthors.length > 0) {
    collect(attrs.metaauthors);
  }
  const rel = attrs.authors;
  if (Array.isArray(rel) && rel.length > 0) {
    collect(rel);
  } else if (rel && typeof rel === "object" && "data" in rel) {
    const data = (rel as { data?: unknown }).data;
    if (Array.isArray(data) && data.length > 0) {
      collect(data);
    }
  }
  return map;
}

export class AuthorService implements IAuthorService {
  private readonly ids: SchemaIds;
  private readonly logger: SchemaLogger;
  private readonly imageService: IImageService;
  private readonly strapiBaseUrl?: string;
  private readonly fetchAuthorBySlugFn: NonNullable<AuthorServiceDeps["fetchAuthorBySlugFn"]>;
  private readonly fetchAllAuthorsForSiteMapFn: NonNullable<
    AuthorServiceDeps["fetchAllAuthorsForSiteMapFn"]
  >;
  private readonly getBySlugMemoized: (slug: string) => Promise<AuthorContent | null>;
  private readonly listForSitemapMemoized: () => Promise<readonly AuthorContent[]>;

  constructor(deps: AuthorServiceDeps = {}) {
    this.ids = deps.ids ?? new SchemaIds(getConfig().MAIN_DOMAIN);
    this.logger = deps.logger ?? silentLogger;
    this.strapiBaseUrl = deps.strapiBaseUrl;
    this.imageService =
      deps.imageService ??
      new ImageService({
        ids: this.ids,
        logger: this.logger,
        strapiBaseUrl: this.strapiBaseUrl,
      });
    this.fetchAuthorBySlugFn = deps.fetchAuthorBySlugFn ?? fetchAuthorBySlug;
    this.fetchAllAuthorsForSiteMapFn =
      deps.fetchAllAuthorsForSiteMapFn ?? fetchAllAuthorsForSiteMap;

    this.getBySlugMemoized = requestMemo(async (slug: string) => {
      const baseUrl = this.resolveStrapiUrl();
      if (!baseUrl || !slug) return null;
      const raw = await this.fetchAuthorBySlugFn(baseUrl, slug);
      return this.normalizeRecord(raw);
    });

    this.listForSitemapMemoized = requestMemo(async () => {
      const baseUrl = this.resolveStrapiUrl();
      if (!baseUrl) return [];
      const records = await this.fetchAllAuthorsForSiteMapFn(baseUrl);
      const out: AuthorContent[] = [];
      for (const raw of records) {
        const normalized = this.normalizeRecord(raw);
        if (normalized) out.push(normalized);
      }
      return out;
    });
  }

  /**
   * Normalize a Strapi `/api/authors` record (or relation entry) keeping the D8 fields (`image`,
   * `sameAs`, `jobTitle`, `type`) whenever Strapi provides them (spec: Person rows · D8 · S21).
   */
  normalizeRecord(raw: unknown): AuthorContent | null {
    const source = unwrapAttributes(raw);
    if (!source) return null;

    const slug = String(source.slug ?? "").trim().toLowerCase();
    const name = String(source.name ?? "").trim();
    if (!slug || !name) return null;

    const plainBio = toPlainText(String(source.bio ?? ""));
    const pageUrl = this.ids.absolute(getAuthorPagePath(slug));
    const type = parseExplicitAuthorType(source, slug);
    const image =
      this.imageService.toAbsoluteStrapiMediaUrl(
        source.image ?? source.photo ?? source.avatar ?? source.profileImage,
        { template: "author", canonicalUrl: pageUrl },
      ) ?? undefined;
    const sameAs = parseSameAsLinks(
      source.sameAs ?? source.socialLinks ?? source.socials,
    );
    const jobTitle = nonEmptyString(
      source.jobTitle ?? source.role ?? source.job_title,
    );
    const rawRecord =
      raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : source;
    const dateCreated = parseOptionalIsoDate(
      source.createdAt ?? source.dateCreated ?? rawRecord.createdAt,
    );
    const dateModified = parseOptionalIsoDate(
      source.updatedAt ?? source.dateModified ?? rawRecord.updatedAt,
    );

    return {
      slug,
      name,
      pageUrl,
      ...(plainBio ? { bio: plainBio } : {}),
      type,
      ...(image ? { image } : {}),
      ...(sameAs ? { sameAs } : {}),
      ...(jobTitle ? { jobTitle } : {}),
      ...(dateCreated ? { dateCreated } : {}),
      ...(dateModified ? { dateModified } : {}),
    };
  }

  /** Load a single Strapi author profile by slug (memoized per request; spec: D8 · D15 · N24). */
  async getBySlug(slug: string): Promise<AuthorContent | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return null;
    return this.getBySlugMemoized(normalized);
  }

  /** Return all authors resolved by `fetchAllAuthorsForSiteMap` (memoized; spec: D15 · N29). */
  async listForSitemap(): Promise<readonly AuthorContent[]> {
    return this.listForSitemapMemoized();
  }

  /** Convenience set of slugs present in Strapi/author index (spec: N29). */
  async resolveExistingRecordSlugs(): Promise<ReadonlySet<string>> {
    const all = await this.listForSitemap();
    return new Set(all.map((entry) => entry.slug));
  }

  /**
   * Resolve the `Article.author` input for a post or guide (spec: Article.author · D8 · S21 · N29 · P0-8).
   * - Strapi author relations (`metaauthors` / `authors`): `"person"` or `"organization"` with `{ pageUrl, name }` (single object for 1 author, array for multi-author posts/guides).
   * - Text-only bylines (`metaauthor` / `metaauthour`): `"name"` with no `@id` or `url` (`P0-8`).
   * - No author: `"none"` (rendered by `ArticleNode` as `{"@id": "https://www.pinegen.ai/#organization"}`).
   */
  async resolveForPost(attributes: unknown): Promise<ArticleAuthorInput> {
    const attrs = unwrapAttributes(attributes);
    if (!attrs) return { kind: "none" };

    const hasRelation = hasStrapiRelationAuthor(attrs);
    const authors = resolveAuthorsForMeta(attrs as PostAttributesWithAuthors);
    if (authors.length === 0) {
      return { kind: "none" };
    }

    if (!hasRelation) {
      const textAuthors: ArticleAuthor[] = authors.map((entry) => ({
        kind: "name",
        name: entry.name,
      }));
      return textAuthors.length === 1 ? textAuthors[0] : textAuthors;
    }

    const relationsBySlug = allRelationRawBySlug(attrs);
    const resolved: ArticleAuthor[] = [];
    for (const entry of authors) {
      const relationRecord = relationsBySlug.get(entry.slug.toLowerCase()) ?? null;
      const fullAuthor =
        (await this.getBySlug(entry.slug)) ??
        (relationRecord ? this.normalizeRecord(relationRecord) : null);

      const entityType: AuthorEntityType =
        fullAuthor?.type ??
        (relationRecord
          ? parseExplicitAuthorType(relationRecord, entry.slug)
          : isConfiguredOrganizationAuthorSlug(entry.slug)
            ? "Organization"
            : "Person");
      const pageUrl =
        fullAuthor?.pageUrl ?? this.ids.absolute(getAuthorPagePath(entry.slug));
      const displayName = fullAuthor?.name ?? entry.name;

      if (entityType === "Organization") {
        resolved.push({ kind: "organization", pageUrl, name: displayName });
      } else {
        resolved.push({ kind: "person", pageUrl, name: displayName });
      }
    }

    if (resolved.length === 0) return { kind: "none" };
    return resolved.length === 1 ? resolved[0] : resolved;
  }

  private resolveStrapiUrl(): string {
    return (this.strapiBaseUrl ?? getConfig().STRAPI_URL ?? "")
      .trim()
      .replace(/\/+$/, "");
  }
}
