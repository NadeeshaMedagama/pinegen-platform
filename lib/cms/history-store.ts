import type { CmsPageKey } from "@/lib/cms/types";
import { cmsFieldFriendlyName } from "@/lib/cms/cms-field-labels";

export const CMS_VERSION_HISTORY_KEY = "version_history";

/** Keys stored on the page row but not part of editable CMS content. */
export const CMS_STORAGE_META_KEYS = new Set([
  "updatedAt",
  "updatedAtMs",
  "updatedBy",
  "revision",
  "draftOwnerId",
  "draftOwnerEmail",
  "page",
  "locale",
  "cmsEnv",
  CMS_VERSION_HISTORY_KEY,
]);

/** Remove nested `version_history` blobs accidentally stored inside history snapshots. */
export function stripNestedVersionHistory(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripNestedVersionHistory);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === CMS_VERSION_HISTORY_KEY) continue;
      out[k] = stripNestedVersionHistory(v);
    }
    return out;
  }
  return value;
}

export type CmsHistoryListItem = {
  id: string;
  summary: string;
  updatedBy: string;
  createdAtMs: number | null;
  snapshot: Record<string, unknown>;
};

export function cmsRowToHistoryPayload(
  row: Record<string, unknown> | null,
): Record<string, unknown> {
  if (!row) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (CMS_STORAGE_META_KEYS.has(k)) continue;
    if (
      v != null &&
      typeof v === "object" &&
      "toDate" in v &&
      typeof (v as { toDate: () => Date }).toDate === "function"
    ) {
      out[k] = (v as { toDate: () => Date }).toDate().toISOString();
    } else {
      out[k] = v as unknown;
    }
  }
  return stripNestedVersionHistory(out) as Record<string, unknown>;
}

/** Short, friendly description of what changed (non-technical). */
export function summarizeCmsDiff(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): string {
  const b = cmsRowToHistoryPayload(before);
  const a = cmsRowToHistoryPayload(after);
  const keys = new Set([...Object.keys(b), ...Object.keys(a)]);
  const changed: string[] = [];
  for (const k of keys) {
    if (JSON.stringify(b[k]) !== JSON.stringify(a[k])) changed.push(k);
  }
  if (changed.length === 0) return "Saved (no text changes detected).";
  if (changed.length <= 4) {
    return `Updated: ${changed.map(cmsFieldFriendlyName).join(", ")}.`;
  }
  return `Updated ${changed.length} content areas on this page.`;
}
