import getConfig from "@/app/utils/config";
import {
  getPostModifiedDate,
  getPostPublishDate,
} from "@/app/lib/resourceDates";
import { fetchStrapiJson, isStrapiUnavailableError } from "@/app/lib/strapiAvailability";

/** Strapi learn-in-depth entry normalized for the article page (flat or `attributes` shape). */
export type LearnInDepthStrapiEntry = {
  id: number | string;
  attributes: Record<string, unknown>;
};

function normalizeEntry(raw: unknown): LearnInDepthStrapiEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (item.attributes && typeof item.attributes === "object") {
    const attrs = item.attributes as Record<string, unknown>;
    return {
      id: (item.id as number | string) ?? (attrs.documentId as string) ?? "",
      attributes: { ...attrs },
    };
  }
  const {
    id,
    documentId,
    createdAt,
    updatedAt,
    publishedAt,
    ...attrs
  } = item;
  const resolvedPublished = getPostPublishDate({ publishedAt, createdAt });
  const resolvedModified = getPostModifiedDate({
    updatedAt,
    publishedAt,
    createdAt,
  });
  const resolvedCreated =
    typeof createdAt === "string" && createdAt.trim()
      ? createdAt.trim()
      : undefined;

  return {
    id: (id as number | string) ?? (documentId as string) ?? "",
    attributes: {
      ...attrs,
      ...(resolvedCreated ? { createdAt: resolvedCreated } : {}),
      ...(resolvedModified ? { updatedAt: resolvedModified } : {}),
      ...(resolvedPublished ? { publishedAt: resolvedPublished } : {}),
    },
  };
}

/**
 * Loads the published learn-in-depth article for a category `name`
 * (matches `LEARN_IN_DEPTH_SECTIONS[].id`, e.g. pine-script-fundamentals).
 *
 * By default a failed Strapi request counts as "no article" (callers such as the schema
 * ContentService degrade gracefully). The guide page passes `throwOnUnavailable: true`: when no
 * article was found and a request failed (network error, timeout, 5xx), it throws
 * StrapiUnavailableError so the page answers a temporary HTTP 500 instead of a 404.
 */
export async function fetchLearnInDepthBySection(
  categoryName: string,
  options: { throwOnUnavailable?: boolean } = {},
): Promise<LearnInDepthStrapiEntry | null> {
  const strapiUrl = getConfig().STRAPI_URL?.replace(/\/+$/, "");
  if (!strapiUrl || !categoryName.trim()) return null;

  const variants = [categoryName.trim(), categoryName.trim().toLowerCase()];
  const unique = [...new Set(variants)];
  let unavailable: unknown = null;

  for (const name of unique) {
    try {
      const url = `${strapiUrl}/api/learn-in-depths?filters[category][name][$eq]=${encodeURIComponent(
        name,
      )}&populate=*`;
      const json = (await fetchStrapiJson(url, { cache: "no-store" })) as {
        data?: unknown[];
      } | null;
      const first = Array.isArray(json?.data) ? json.data[0] : null;
      const normalized = normalizeEntry(first);
      if (normalized) return normalized;
    } catch (error) {
      if (isStrapiUnavailableError(error)) unavailable = unavailable ?? error;
      continue;
    }
  }

  if (unavailable && options.throwOnUnavailable) throw unavailable;
  return null;
}
