import type {
  ManualCmsBlock,
  ManualCmsNavGroup,
  ManualCmsPage,
  ManualCmsPayload,
} from "./types";

export type ManualNavGroupView = {
  id: string;
  title: string;
  order: number;
  pages: ManualCmsPage[];
};

export type ManualCmsView = {
  metaTitle?: string;
  metaDescription?: string;
  h1: string;
  headerSubtitle?: string;
  navGroups: ManualNavGroupView[];
  pagesBySlug: Record<string, ManualCmsPage>;
  defaultSlug: string;
};

function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );
}

function normalizeBlocks(blocks: ManualCmsBlock[] | undefined): ManualCmsBlock[] {
  if (!blocks?.length) return [];
  return sortByOrder(blocks).map((b, i) => ({ ...b, order: i }));
}

/** Convert legacy flat `sections` into a single navigable page (migration helper). */
function pagesFromLegacySections(
  payload: Partial<ManualCmsPayload>,
): ManualCmsPage[] {
  const sections = payload.sections ?? [];
  if (!sections.length) return [];

  return sections.map((s, i) => ({
    slug: `section-${i}`,
    title: s.sectionTitle,
    sidebarLabel: s.sectionTitle,
    navGroupId: "legacy",
    order: s.order ?? i,
    isVisible: s.isVisible !== false,
    blocks: [
      { type: "h1" as const, text: s.sectionTitle, order: 0 },
      { type: "p" as const, text: s.sectionBody, order: 1 },
    ],
  }));
}

/**
 * Normalize a raw CMS payload into a structured view for the live manual UI.
 */
export function manualCmsPayloadToView(
  payload: Partial<ManualCmsPayload> | null | undefined,
): ManualCmsView | null {
  if (!payload) return null;

  let pages = (payload.pages ?? []).filter((p) => p.isVisible !== false);
  let navGroups = (payload.navGroups ?? []).filter((g) => g.isVisible !== false);

  if (!pages.length && payload.sections?.length) {
    pages = pagesFromLegacySections(payload);
    navGroups = [
      {
        id: "legacy",
        title: "User Manual",
        order: 0,
        isVisible: true,
      },
    ];
  }

  if (!pages.length) return null;

  pages = sortByOrder(
    pages.map((p) => ({
      ...p,
      blocks: normalizeBlocks(p.blocks),
    })),
  );

  const groupMap = new Map<string, Omit<ManualNavGroupView, "pages">>();
  for (const g of navGroups) {
    if (g.id) {
      groupMap.set(g.id, {
        id: g.id,
        title: g.title || "",
        order: g.order ?? 99,
      });
    }
  }

  const pagesBySlug: Record<string, ManualCmsPage> = {};
  for (const p of pages) {
    if (p.slug) {
      pagesBySlug[p.slug] = p;
      if (p.navGroupId && !groupMap.has(p.navGroupId)) {
        groupMap.set(p.navGroupId, {
          id: p.navGroupId,
          title: p.navGroupId,
          order: 99,
        });
      }
    }
  }

  const navGroupViews: ManualNavGroupView[] = sortByOrder(
    [...groupMap.values()],
  ).map((g) => ({
    id: g.id,
    title: g.title,
    order: g.order ?? 0,
    pages: pages.filter((p) => p.navGroupId === g.id),
  }));

  const defaultSlug = pages[0]?.slug ?? "welcome";

  return {
    metaTitle: payload.metaTitle,
    metaDescription: payload.metaDescription,
    h1: payload.h1?.trim() || "User Manual",
    headerSubtitle: payload.headerSubtitle,
    navGroups: navGroupViews.filter((g) => g.pages.length > 0),
    pagesBySlug,
    defaultSlug,
  };
}
