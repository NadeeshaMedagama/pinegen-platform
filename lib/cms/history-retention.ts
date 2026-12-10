/** Minimum publish history rows that must always remain per page/locale. */
export const CMS_HISTORY_MIN_RETAINED = 2;

export type HistoryRetentionEntry = { id: string };

/**
 * Whether a history row may be deleted.
 * `orderedNewestFirst` must be sorted newest → oldest (same as listPageHistory).
 */
export function isHistoryEntryDeletable(
  historyId: string,
  orderedNewestFirst: readonly HistoryRetentionEntry[],
): boolean {
  const index = orderedNewestFirst.findIndex((row) => row.id === historyId);
  if (index < 0) return false;
  return index >= CMS_HISTORY_MIN_RETAINED;
}

export class CmsHistoryNotFoundError extends Error {
  constructor() {
    super("Publish history entry was not found.");
    this.name = "CmsHistoryNotFoundError";
  }
}

export class CmsHistoryProtectedError extends Error {
  constructor() {
    super(
      "The latest two publish history entries cannot be deleted and must be preserved.",
    );
    this.name = "CmsHistoryProtectedError";
  }
}
