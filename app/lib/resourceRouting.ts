import {
  RESOURCE_SECTIONS,
  type ResourceSectionId,
} from "@/app/lib/resourceSections";
import { ROUTES } from "@/lib/routes";

const normalize = (value: string) => value.trim().toLowerCase();

export function getCategoryIdFromTitle(
  title: string,
): ResourceSectionId | null {
  if (!title) return null;
  const normalized = normalize(title);
  const match = RESOURCE_SECTIONS.find(
    (section) =>
      normalize(section.title) === normalized ||
      normalize(section.id) === normalized,
  );
  return match?.id ?? null;
}

export function getSectionIdFromPostAttributes(
  attributes: any,
): ResourceSectionId | null {
  if (!attributes) return null;

  const category = attributes.category;
  const categoryName =
    typeof category === "string"
      ? category
      : category && typeof category === "object" && "name" in category
        ? (category as any).name
        : null;

  const typesRaw = attributes.Types;
  const types = Array.isArray(typesRaw)
    ? typesRaw
    : typeof typesRaw === "string"
      ? [typesRaw]
      : [];

  const candidates = [categoryName, ...types]
    .filter(Boolean)
    .map((v) => normalize(String(v)));

  for (const section of RESOURCE_SECTIONS) {
    if (
      candidates.includes(normalize(section.id)) ||
      candidates.includes(normalize(section.title))
    ) {
      return section.id;
    }
  }

  return null;
}

export function getResourceItemUrlFromPost(post: any): string {
  const attributes = post?.attributes ?? post;
  const slug = String(attributes?.slug ?? "").trim();
  const slugLower = slug.toLowerCase();
  if (!slugLower) return ROUTES.RESOURCES;

  const sectionId = getSectionIdFromPostAttributes(attributes) || "pinegen-ai-blogs";
  return `${ROUTES.RESOURCES}/${sectionId}/${slugLower}`;
}

/** Canonical path for an author profile page. */
export function getAuthorPagePath(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  return normalized
    ? `/resources/authors/${encodeURIComponent(normalized)}`
    : "/resources/authors";
}
