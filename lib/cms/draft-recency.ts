function rowUpdatedAtMs(row: Record<string, unknown> | null): number | null {
  if (!row) return null;

  let latest: number | null = null;
  const updatedAtMs = row.updatedAtMs;
  if (typeof updatedAtMs === "number" && Number.isFinite(updatedAtMs)) {
    latest = updatedAtMs;
  }

  const updatedAt = row.updatedAt;
  if (typeof updatedAt === "string") {
    const parsed = Date.parse(updatedAt);
    if (Number.isFinite(parsed)) {
      latest = latest === null ? parsed : Math.max(latest, parsed);
    }
  }

  return latest;
}

/**
 * A preview draft should only overlay published CMS data when it is newer.
 * Otherwise an old draft row can make the editor show stale content after a
 * newer live publish or direct database update.
 */
export function selectFreshCmsDraft(
  published: Record<string, unknown> | null,
  draft: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!draft) return null;
  if (!published) return draft;

  const draftUpdatedAt = rowUpdatedAtMs(draft);
  const publishedUpdatedAt = rowUpdatedAtMs(published);

  if (draftUpdatedAt === null || publishedUpdatedAt === null) {
    return draft;
  }

  return draftUpdatedAt > publishedUpdatedAt ? draft : null;
}
