import type { ManualCmsPayload } from "./types";
import {
  MANUAL_NAV_GROUP_DEFS,
  MANUAL_PAGE_DEFINITIONS,
} from "./manual-page-manifest";
import { flattenManualPageBlocks } from "./manual-content-flattener";

function strAt(
  obj: Record<string, unknown> | undefined,
  path: string[],
): string {
  let cur: unknown = obj;
  for (const p of path) {
    if (!cur || typeof cur !== "object") return "";
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur.trim() : "";
}

/**
 * Build a full Manual CMS payload from `messages/{locale}.json` Manual section.
 */
export function buildManualExportPayload(
  messages: Record<string, unknown>,
): ManualCmsPayload {
  const manual = messages.Manual as Record<string, unknown> | undefined;
  const sidebar = manual?.sidebar as Record<string, string> | undefined;
  const content = manual?.content as
    | Record<string, Record<string, unknown>>
    | undefined;

  const headerTitle = strAt(manual, ["header", "title"]) || "User Manual";
  const headerSubtitle =
    strAt(manual, ["header", "subtitle"]) ||
    "Everything you need to set up your account and use PineGen AI with confidence";

  const navGroups = MANUAL_NAV_GROUP_DEFS.map((g) => ({
    id: g.id,
    title: sidebar?.[g.titleKey.replace("sidebar.", "")] ?? g.id,
    order: g.order,
    isVisible: true,
  }));

  const pages = MANUAL_PAGE_DEFINITIONS.map((def) => {
    const sidebarKey = def.sidebarLabelKey.replace("sidebar.", "");
    const sidebarLabel = sidebar?.[sidebarKey] ?? def.slug;
    const blocks = flattenManualPageBlocks(
      content,
      def.contentKeys,
      def.images,
    );
    const firstKey = def.contentKeys[0];
    const pageTitle =
      (typeof content?.[firstKey]?.title === "string"
        ? content[firstKey].title
        : "") || sidebarLabel;

    return {
      slug: def.slug,
      title: pageTitle,
      sidebarLabel,
      navGroupId: def.navGroupId,
      order: def.order,
      isVisible: true,
      blocks,
    };
  });

  return {
    metaTitle: `PineGen AI | ${headerTitle}`.slice(0, 200),
    metaDescription: headerSubtitle.slice(0, 500),
    h1: headerTitle,
    headerSubtitle,
    navGroups,
    pages,
  };
}
