/**
 * Supabase (PostgreSQL) implementation of ICmsRepository.
 *
 * All reads and writes target the `cms_pages`, `cms_route_seo`, and
 * `cms_page_history` tables defined in lib/supabase/schema.sql.
 *
 * No caching is performed here. Caching is the sole responsibility of
 * the cache layer (lib/cms/cache/cms-cache.ts) that wraps this class.
 */
import { getSupabaseCmsClient } from "@/lib/supabase/cms-client";
import { sanitizeCmsEnvironmentKey } from "@/lib/cms/environment";
import { normalizeMarketingPathname, routeSeoDocKey } from "@/lib/cms/route-seo-storage";
import { CMS_STORAGE_META_KEYS, stripNestedVersionHistory } from "@/lib/cms/history-store";
import { CmsRevisionConflictError } from "./ICmsRepository";
import type {
  ICmsRepository,
  CmsPageRecord,
  SavePageParams,
  ListPagesParams,
  AppendHistoryParams,
  SaveRouteSeoParams,
  CmsHistoryEntry,
} from "./ICmsRepository";
import {
  CmsHistoryNotFoundError,
  CmsHistoryProtectedError,
  CMS_HISTORY_MIN_RETAINED,
  isHistoryEntryDeletable,
} from "@/lib/cms/history-retention";
import type { CmsPageKey } from "@/lib/cms/types";

type CmsPageDbRow = {
  env_key: string;
  page_key: CmsPageKey;
  locale: string;
  payload: Record<string, unknown> | null;
  revision: number | null;
  updated_at: string | null;
  updated_by: string | null;
};

function stripMeta(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (!CMS_STORAGE_META_KEYS.has(k)) out[k] = v;
  }
  return out;
}

function stripUndefined(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripUndefined).filter((v) => v !== undefined);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const cleaned = stripUndefined(v);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }
  return value === undefined ? undefined : value;
}

function isUniqueConstraintError(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

function cmsPageDbRowToPayload(row: CmsPageDbRow): Record<string, unknown> {
  const payload = row.payload ?? {};
  return {
    ...payload,
    updatedAt:
      typeof row.updated_at === "string" ? row.updated_at : payload.updatedAt,
    updatedBy:
      typeof row.updated_by === "string" ? row.updated_by : payload.updatedBy,
    revision:
      typeof row.revision === "number"
        ? row.revision
        : typeof payload.revision === "number"
          ? payload.revision
          : 1,
  };
}

export class SupabaseCmsRepository implements ICmsRepository {
  // ─── Pages ──────────────────────────────────────────────────────────────────

  async findPage(
    page: CmsPageKey,
    locale: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null> {
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const loc = locale.trim().toLowerCase() || "en";

    const { data, error } = await db
      .from("cms_pages")
      .select("payload, revision, updated_at, updated_by")
      .eq("env_key", env)
      .eq("page_key", page)
      .eq("locale", loc)
      .maybeSingle();

    if (error) {
      console.error("[SupabaseCmsRepository] findPage error", { page, loc, env, error });
      return null;
    }
    if (!data) return null;

    return cmsPageDbRowToPayload(data as CmsPageDbRow);
  }

  async listPages(params: ListPagesParams): Promise<CmsPageRecord[]> {
    const db = getSupabaseCmsClient();
    const envKeys = params.envKeys.map(sanitizeCmsEnvironmentKey);
    const locales = params.locales.map((locale) => locale.trim().toLowerCase() || "en");
    const pages = Array.from(new Set(params.pages));

    if (!envKeys.length || !locales.length || !pages.length) return [];

    const { data, error } = await db
      .from("cms_pages")
      .select("env_key, page_key, locale, payload, revision, updated_at, updated_by")
      .in("env_key", envKeys)
      .in("page_key", pages)
      .in("locale", locales);

    if (error) {
      console.error("[SupabaseCmsRepository] listPages error", {
        envKeys,
        locales,
        pages,
        error,
      });
      return [];
    }

    return ((data ?? []) as CmsPageDbRow[]).map((row) => ({
      page: row.page_key,
      locale: row.locale,
      envKey: row.env_key,
      data: cmsPageDbRowToPayload(row),
    }));
  }

  async savePage(params: SavePageParams): Promise<number> {
    const { page, locale, data, editorEmail, envKey } = params;
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const loc = locale.trim().toLowerCase() || "en";

    const { updatedAt: _ua, updatedBy: _ub, page: _pg, locale: _lc, ...rest } =
      data as Record<string, unknown>;

    const cleaned = (stripUndefined(rest) as Record<string, unknown>) ?? {};

    const existing = await this.findPage(page, loc, env);
    const currentRevision =
      typeof existing?.revision === "number" ? existing.revision : 0;
    if (
      typeof params.expectedRevision === "number" &&
      currentRevision !== params.expectedRevision
    ) {
      throw new CmsRevisionConflictError();
    }
    const updatedAt = new Date().toISOString();
    const nextRevision = currentRevision + 1;
    const merged = {
      ...(existing ?? {}),
      ...cleaned,
      page,
      locale: loc,
      cmsEnv: env,
      updatedAtMs: Date.now(),
      updatedAt,
      updatedBy: editorEmail,
      revision: nextRevision,
    };

    const row = {
      env_key: env,
      page_key: page,
      locale: loc,
      payload: merged,
      revision: nextRevision,
      updated_at: updatedAt,
      updated_by: editorEmail,
    };

    if (!existing) {
      const { data: inserted, error } = await db
        .from("cms_pages")
        .insert(row)
        .select("revision")
        .single();

      if (isUniqueConstraintError(error)) {
        throw new CmsRevisionConflictError();
      }
      if (error) {
        throw new Error(
          `[SupabaseCmsRepository] savePage failed: ${error.message}`,
        );
      }
      return Number(inserted.revision);
    }

    const { data: updated, error } = await db
      .from("cms_pages")
      .update(row)
      .eq("env_key", env)
      .eq("page_key", page)
      .eq("locale", loc)
      .eq("revision", currentRevision)
      .select("revision")
      .maybeSingle();

    if (error) {
      throw new Error(
        `[SupabaseCmsRepository] savePage failed: ${error.message}`,
      );
    }
    if (!updated) {
      throw new CmsRevisionConflictError();
    }
    return Number(updated.revision);
  }

  // ─── Route SEO ───────────────────────────────────────────────────────────────

  async findRouteSeo(
    pathname: string,
    envKey: string,
  ): Promise<Record<string, unknown> | null> {
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const normalized = normalizeMarketingPathname(pathname);
    const pathKey = routeSeoDocKey(normalized);

    const { data, error } = await db
      .from("cms_route_seo")
      .select("payload, revision")
      .eq("env_key", env)
      .eq("path_key", pathKey)
      .maybeSingle();

    if (error) {
      console.error("[SupabaseCmsRepository] findRouteSeo error", { normalized, env, error });
      return null;
    }
    if (!data) return null;
    const payload = (data.payload as Record<string, unknown>) ?? {};
    return {
      ...payload,
      revision:
        typeof data.revision === "number"
          ? data.revision
          : typeof payload.revision === "number"
            ? payload.revision
            : 1,
    };
  }

  async saveRouteSeo(params: SaveRouteSeoParams): Promise<number> {
    const { pathname, data, editorEmail, envKey } = params;
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const normalized = normalizeMarketingPathname(pathname);
    const pathKey = routeSeoDocKey(normalized);

    const { updatedAt: _ua, updatedBy: _ub, cmsEnv: _ce, ...rest } =
      data as Record<string, unknown>;
    const cleaned = (stripUndefined(rest) as Record<string, unknown>) ?? {};

    const existing = await this.findRouteSeo(pathname, env);
    const currentRevision =
      typeof existing?.revision === "number" ? existing.revision : 0;
    if (
      typeof params.expectedRevision === "number" &&
      currentRevision !== params.expectedRevision
    ) {
      throw new CmsRevisionConflictError();
    }
    const updatedAt = new Date().toISOString();
    const nextRevision = currentRevision + 1;
    const merged = {
      ...(existing ?? {}),
      ...cleaned,
      pathname: normalized,
      cmsEnv: env,
      updatedAtMs: Date.now(),
      updatedAt,
      updatedBy: editorEmail,
      revision: nextRevision,
    };

    const row = {
      env_key: env,
      path_key: pathKey,
      pathname: normalized,
      payload: merged,
      revision: nextRevision,
      updated_at: updatedAt,
      updated_by: editorEmail,
    };

    if (!existing) {
      const { data: inserted, error } = await db
        .from("cms_route_seo")
        .insert(row)
        .select("revision")
        .single();

      if (isUniqueConstraintError(error)) {
        throw new CmsRevisionConflictError();
      }
      if (error) {
        throw new Error(
          `[SupabaseCmsRepository] saveRouteSeo failed: ${error.message}`,
        );
      }
      return Number(inserted.revision);
    }

    const { data: updated, error } = await db
      .from("cms_route_seo")
      .update(row)
      .eq("env_key", env)
      .eq("path_key", pathKey)
      .eq("revision", currentRevision)
      .select("revision")
      .maybeSingle();

    if (error) {
      throw new Error(
        `[SupabaseCmsRepository] saveRouteSeo failed: ${error.message}`,
      );
    }
    if (!updated) {
      throw new CmsRevisionConflictError();
    }
    return Number(updated.revision);
  }

  // ─── History ─────────────────────────────────────────────────────────────────

  async appendPageHistory(params: AppendHistoryParams): Promise<void> {
    const { page, locale, snapshot, summary, updatedBy, envKey } = params;
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const loc = locale.trim().toLowerCase() || "en";

    const cleanSnapshot = stripNestedVersionHistory(snapshot) as Record<string, unknown>;

    const { error } = await db.from("cms_page_history").insert({
      env_key: env,
      page_key: page,
      locale: loc,
      snapshot: cleanSnapshot,
      summary,
      updated_by: updatedBy,
      created_at: new Date().toISOString(),
    });

    if (error) {
      throw new Error(
        `[SupabaseCmsRepository] appendPageHistory failed: ${error.message}`,
      );
    }
  }

  async listPageHistory(
    page: CmsPageKey,
    locale: string,
    max: number,
    envKey: string,
  ): Promise<CmsHistoryEntry[]> {
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const loc = locale.trim().toLowerCase() || "en";
    const limit = Math.min(Math.max(max, 1), 50);

    const { data, error } = await db
      .from("cms_page_history")
      .select("id, summary, updated_by, created_at, snapshot")
      .eq("env_key", env)
      .eq("page_key", page)
      .eq("locale", loc)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("[SupabaseCmsRepository] listPageHistory error", error);
      return [];
    }

    return (data ?? []).map((row, index) => ({
      id: String(row.id),
      summary: String(row.summary ?? "Saved update"),
      updatedBy: String(row.updated_by ?? ""),
      createdAtMs: row.created_at ? new Date(row.created_at as string).getTime() : null,
      snapshot: (stripNestedVersionHistory(
        (row.snapshot as Record<string, unknown>) ?? {},
      ) as Record<string, unknown>),
      deletable: index >= CMS_HISTORY_MIN_RETAINED,
    }));
  }

  async deletePageHistoryEntry(params: {
    id: string;
    page: CmsPageKey;
    locale: string;
    envKey: string;
  }): Promise<void> {
    const { id, page, locale, envKey } = params;
    const db = getSupabaseCmsClient();
    const env = sanitizeCmsEnvironmentKey(envKey);
    const loc = locale.trim().toLowerCase() || "en";
    const historyId = id.trim();
    if (!historyId) {
      throw new CmsHistoryNotFoundError();
    }

    const entries = await this.listPageHistory(page, loc, 50, env);
    if (!isHistoryEntryDeletable(historyId, entries)) {
      const exists = entries.some((row) => row.id === historyId);
      if (!exists) throw new CmsHistoryNotFoundError();
      throw new CmsHistoryProtectedError();
    }

    const { error, count } = await db
      .from("cms_page_history")
      .delete({ count: "exact" })
      .eq("id", historyId)
      .eq("env_key", env)
      .eq("page_key", page)
      .eq("locale", loc);

    if (error) {
      throw new Error(
        `[SupabaseCmsRepository] deletePageHistoryEntry failed: ${error.message}`,
      );
    }
    if (!count) {
      throw new CmsHistoryNotFoundError();
    }
  }
}
