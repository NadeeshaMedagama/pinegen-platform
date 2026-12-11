import { getSupabaseCmsClient } from "@/lib/supabase/cms-client";
import type { CmsSession } from "@/lib/cms/session";
import { normalizeMarketingPathname, routeSeoDocKey } from "@/lib/cms/route-seo-storage";

export type CmsEditLock = {
  id: string;
  envKey: string;
  resourceKey: string;
  ownerId: string;
  ownerEmail: string;
  ownerRole: string;
  expiresAt: string;
};

export class CmsLockConflictError extends Error {
  constructor(public readonly lock: CmsEditLock) {
    super(`This content is currently being edited by ${lock.ownerEmail}.`);
    this.name = "CmsLockConflictError";
  }
}

export class CmsLockRequiredError extends Error {
  constructor(message = "Acquire the edit lock before saving this content.") {
    super(message);
    this.name = "CmsLockRequiredError";
  }
}

function mapLock(row: Record<string, unknown>): CmsEditLock {
  return {
    id: String(row.id),
    envKey: String(row.env_key),
    resourceKey: String(row.resource_key),
    ownerId: String(row.owner_id),
    ownerEmail: String(row.owner_email),
    ownerRole: String(row.owner_role),
    expiresAt: String(row.expires_at),
  };
}

export function cmsPageLockKey(page: string, locale: string): string {
  return `page:${page}:${locale.trim().toLowerCase() || "en"}`;
}

export function cmsRouteSeoLockKey(pathname: string): string {
  const normalized = normalizeMarketingPathname(pathname);
  return `route-seo:${routeSeoDocKey(normalized)}`;
}

function isUniqueConstraintError(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

export class CmsLockRepository {
  async acquire(params: {
    envKey: string;
    resourceKey: string;
    session: CmsSession;
    ttlMs?: number;
    force?: boolean;
  }): Promise<CmsEditLock> {
    const db = getSupabaseCmsClient();
    const now = Date.now();
    const expiresAt = new Date(now + (params.ttlMs ?? 120_000)).toISOString();

    const row = {
      env_key: params.envKey,
      resource_key: params.resourceKey,
      owner_id: params.session.userId,
      owner_email: params.session.email,
      owner_role: params.session.role,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    };

    const inserted = await db
      .from("cms_edit_locks")
      .insert(row)
      .select("*")
      .single();

    if (!inserted.error) {
      return mapLock(inserted.data as Record<string, unknown>);
    }

    if (!isUniqueConstraintError(inserted.error)) {
      throw new Error(
        `[CmsLockRepository] acquire failed: ${inserted.error.message}`,
      );
    }

    let update = db
      .from("cms_edit_locks")
      .update(row)
      .eq("env_key", params.envKey)
      .eq("resource_key", params.resourceKey);

    if (!params.force) {
      update = update.or(
        `owner_id.eq.${params.session.userId},expires_at.lte.${new Date(now).toISOString()}`,
      );
    }

    const { data, error } = await update.select("*").maybeSingle();

    if (error) {
      throw new Error(`[CmsLockRepository] acquire failed: ${error.message}`);
    }
    if (data) {
      return mapLock(data as Record<string, unknown>);
    }

    const { data: existingData, error: existingError } = await db
      .from("cms_edit_locks")
      .select("*")
      .eq("env_key", params.envKey)
      .eq("resource_key", params.resourceKey)
      .maybeSingle();

    if (existingError) {
      throw new Error(
        `[CmsLockRepository] lock lookup failed: ${existingError.message}`,
      );
    }
    if (!existingData) {
      throw new CmsLockRequiredError("The edit lock changed. Try again.");
    }
    throw new CmsLockConflictError(
      mapLock(existingData as Record<string, unknown>),
    );
  }

  async assertOwned(params: {
    envKey: string;
    resourceKey: string;
    session: CmsSession;
  }): Promise<void> {
    const db = getSupabaseCmsClient();
    const { data, error } = await db
      .from("cms_edit_locks")
      .select("*")
      .eq("env_key", params.envKey)
      .eq("resource_key", params.resourceKey)
      .maybeSingle();

    if (error) {
      throw new Error(`[CmsLockRepository] assert failed: ${error.message}`);
    }
    if (!data) throw new CmsLockRequiredError();

    const lock = mapLock(data as Record<string, unknown>);
    const expired = Date.parse(lock.expiresAt) <= Date.now();
    if (expired) throw new CmsLockRequiredError("The edit lock expired. Reload and try again.");
    if (!expired && lock.ownerId !== params.session.userId) {
      throw new CmsLockConflictError(lock);
    }
  }

  async release(params: {
    envKey: string;
    resourceKey: string;
    session: CmsSession;
    force?: boolean;
  }): Promise<void> {
    const db = getSupabaseCmsClient();
    let query = db
      .from("cms_edit_locks")
      .delete()
      .eq("env_key", params.envKey)
      .eq("resource_key", params.resourceKey);

    if (!params.force) {
      query = query.eq("owner_id", params.session.userId);
    }

    const { error } = await query;
    if (error) {
      throw new Error(`[CmsLockRepository] release failed: ${error.message}`);
    }
  }
}

