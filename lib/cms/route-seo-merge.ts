import type { RouteSeoPayload } from "@/lib/cms/types";

const ROUTE_SEO_STORAGE_META_KEYS = new Set([
  "updatedAt",
  "updatedAtMs",
  "updatedBy",
  "cmsEnv",
  "pathname",
  "draftOwnerId",
  "draftOwnerEmail",
]);

export function stripRouteStorageMeta(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    if (ROUTE_SEO_STORAGE_META_KEYS.has(key)) continue;
    out[key] = value;
  }
  return out;
}

function mergeRecord(
  server: Record<string, unknown>,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  return { ...defaults, ...server };
}

function asSeoBlock(row: Record<string, unknown>): RouteSeoPayload {
  return {
    metaTitle: typeof row.metaTitle === "string" ? row.metaTitle : "",
    metaDescription:
      typeof row.metaDescription === "string" ? row.metaDescription : "",
  };
}

function rowUpdatedAtMs(row: Record<string, unknown> | null): number | null {
  if (!row) return null;

  const updatedAtMs = row.updatedAtMs;
  if (typeof updatedAtMs === "number" && Number.isFinite(updatedAtMs)) {
    return updatedAtMs;
  }

  const updatedAt = row.updatedAt;
  if (typeof updatedAt === "string") {
    const parsed = Date.parse(updatedAt);
    if (Number.isFinite(parsed)) return parsed;
  }

  return null;
}

function freshDraftSeo(
  published: Record<string, unknown> | null,
  draft: Record<string, unknown> | null,
  currentUserId?: string,
): Record<string, unknown> | null {
  if (!draft) return null;
  const draftOwnerId = draft.draftOwnerId;
  if (
    typeof draftOwnerId === "string" &&
    draftOwnerId.trim() &&
    currentUserId &&
    draftOwnerId !== currentUserId
  ) {
    return null;
  }
  if (!published) return draft;

  const draftUpdatedAt = rowUpdatedAtMs(draft);
  const publishedUpdatedAt = rowUpdatedAtMs(published);
  if (draftUpdatedAt === null || publishedUpdatedAt === null) return draft;

  return draftUpdatedAt > publishedUpdatedAt ? draft : null;
}

export function mergeRouteSeoForEditor(
  defaults: Record<string, unknown>,
  published: Record<string, unknown> | null,
  draft: Record<string, unknown> | null,
  currentUserId?: string,
): { editor: RouteSeoPayload; published: RouteSeoPayload } {
  const pubMerged = mergeRecord(
    published ? stripRouteStorageMeta(published) : {},
    defaults,
  );
  const freshDraft = freshDraftSeo(published, draft, currentUserId);
  const draftPayload = freshDraft ? stripRouteStorageMeta(freshDraft) : {};
  const hasDraft = Object.keys(draftPayload).length > 0;
  const finalMerged = hasDraft ? mergeRecord(draftPayload, pubMerged) : pubMerged;

  return {
    published: asSeoBlock(pubMerged),
    editor: asSeoBlock(finalMerged),
  };
}
