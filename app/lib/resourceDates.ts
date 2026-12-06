/**
 * Single source of truth for resource post and guide publish/modified dates (spec: D16 · N25).
 *
 * Strapi v5 rewrites `publishedAt` every time a post is re-published, so `getPostPublishDate`
 * uses stable `createdAt` first (falling back to `publishedAt` only when `createdAt` is missing),
 * and `getPostModifiedDate` returns the latest timestamp among `updatedAt`, `publishedAt`, and
 * `createdAt` (never earlier than `datePublished`). Neither helper ever falls back to the current
 * time (`new Date().toISOString()`). With no date, returns `undefined` so the UI shows none and
 * the schema marks up none.
 */

export type DateCarrier = {
  publishedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type PostLikeWithDates =
  | DateCarrier
  | { attributes?: DateCarrier | null }
  | null
  | undefined;

function pickDateString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function unwrapDates(post: PostLikeWithDates): DateCarrier | null {
  if (!post || typeof post !== "object") return null;
  if (
    "attributes" in post &&
    post.attributes &&
    typeof post.attributes === "object"
  ) {
    return post.attributes;
  }
  return post as DateCarrier;
}

function pickLatestDate(
  candidates: readonly (string | undefined)[],
): string | undefined {
  let latestStr: string | undefined;
  let latestMs = Number.NEGATIVE_INFINITY;

  for (const candidate of candidates) {
    if (!candidate) continue;
    const parsedMs = Date.parse(candidate);
    if (Number.isFinite(parsedMs)) {
      if (parsedMs > latestMs) {
        latestMs = parsedMs;
        latestStr = candidate;
      }
    } else if (latestStr === undefined) {
      latestStr = candidate;
    }
  }

  return latestStr;
}

/**
 * Returns a post's or guide's stable publish date: `createdAt`, else `publishedAt`, else
 * `undefined`. Never invents the current time (spec: D16 revised).
 */
export function getPostPublishDate(post: PostLikeWithDates): string | undefined {
  const source = unwrapDates(post);
  if (!source) return undefined;
  return pickDateString(source.createdAt) ?? pickDateString(source.publishedAt);
}

/**
 * Returns a post's or guide's last-modified date: the latest of `updatedAt`, `publishedAt`, and
 * `datePublished` (`createdAt`), so `dateModified` is never earlier than `datePublished`.
 * Never invents the current time (spec: D16 revised).
 */
export function getPostModifiedDate(post: PostLikeWithDates): string | undefined {
  const source = unwrapDates(post);
  if (!source) return undefined;
  return pickLatestDate([
    pickDateString(source.updatedAt),
    pickDateString(source.publishedAt),
    pickDateString(source.createdAt),
  ]);
}

/** Numeric timestamp (ms) of `getPostPublishDate(post)` for descending sort, or `0` if absent/invalid. */
export function getPostPublishTimestamp(post: PostLikeWithDates): number {
  const dateStr = getPostPublishDate(post);
  if (!dateStr) return 0;
  const ms = Date.parse(dateStr);
  return Number.isFinite(ms) ? ms : 0;
}
