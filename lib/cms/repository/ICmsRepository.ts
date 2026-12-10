import type { CmsPageKey } from "@/lib/cms/types";

export type CmsHistoryEntry = {
  id: string;
  summary: string;
  updatedBy: string;
  createdAtMs: number | null;
  snapshot: Record<string, unknown>;
  /** False for the newest two entries (mandatory retention). */
  deletable: boolean;
};

export type SavePageParams = {
  page: CmsPageKey;
  locale: string;
  data: Record<string, unknown>;
  editorEmail: string;
  envKey: string;
  expectedRevision?: number;
};

export type CmsPageRecord = {
  page: CmsPageKey;
  locale: string;
  envKey: string;
  data: Record<string, unknown>;
};

export type ListPagesParams = {
  pages: readonly CmsPageKey[];
  locales: readonly string[];
  envKeys: readonly string[];
};

export type AppendHistoryParams = {
  page: CmsPageKey;
  locale: string;
  snapshot: Record<string, unknown>;
  summary: string;
  updatedBy: string;
  envKey: string;
};

export type SaveRouteSeoParams = {
  pathname: string;
  data: Record<string, unknown>;
  editorEmail: string;
  envKey: string;
  expectedRevision?: number;
};

export class CmsRevisionConflictError extends Error {
  constructor(
    message = "This content changed after you loaded it. Reload before saving.",
  ) {
    super(message);
    this.name = "CmsRevisionConflictError";
  }
}

/**
 * Repository contract for all CMS persistence operations.
 * Implementations must not introduce caching - that concern belongs
 * exclusively to the cache layer that wraps this interface.
 */
export interface ICmsRepository {
  /**
   * Fetch a single page content row for the given page, locale, and environment.
   * Returns null if no record exists for this combination.
   */
  findPage(
    page: CmsPageKey,
    locale: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null>;

  /**
   * Fetch CMS page rows for a set of page/locale/environment keys.
   * Callers should still filter to their exact supported page-locale pairs.
   */
  listPages(params: ListPagesParams): Promise<CmsPageRecord[]>;

  /**
   * Upsert CMS page content for the given page, locale, and environment.
   * The provided payload contains explicit changed fields to merge.
   */
  savePage(params: SavePageParams): Promise<number>;

  /**
   * Fetch route-level SEO overrides for a normalized marketing pathname.
   */
  findRouteSeo(
    pathname: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null>;

  /**
   * Upsert route-level SEO overrides for a normalized marketing pathname.
   * The provided payload contains explicit changed fields to merge.
   */
  saveRouteSeo(params: SaveRouteSeoParams): Promise<number>;

  /**
   * Append an immutable history snapshot entry for a CMS page publish event.
   */
  appendPageHistory(params: AppendHistoryParams): Promise<void>;

  /**
   * List the most recent history entries for a given page/locale, newest first.
   */
  listPageHistory(
    page: CmsPageKey,
    locale: string,
    max: number,
    envKey: string,
  ): Promise<CmsHistoryEntry[]>;

  /**
   * Permanently delete one publish history row after retention checks.
   */
  deletePageHistoryEntry(params: {
    id: string;
    page: CmsPageKey;
    locale: string;
    envKey: string;
  }): Promise<void>;
}
