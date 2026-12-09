import type { ManualBlockRow, ManualPageRow } from "./cmsPageDrafts";
import { emptyManualBlock } from "./cmsPageDrafts";

export const MANUAL_BLOCK_TYPE_OPTIONS = [
  "h1",
  "h2",
  "h3",
  "p",
  "li",
  "image",
  "divider",
  "link",
] as const;

export type ManualBlockType = (typeof MANUAL_BLOCK_TYPE_OPTIONS)[number];

export function reorderList<T>(
  items: T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function syncBlockOrders(blocks: ManualBlockRow[]): ManualBlockRow[] {
  return blocks.map((b, i) => ({ ...b, order: String(i) }));
}

export function syncPageOrders(pages: ManualPageRow[]): ManualPageRow[] {
  return pages.map((p, i) => ({ ...p, order: String(i) }));
}

export function createManualBlock(
  type: ManualBlockType,
  order = "0",
): ManualBlockRow {
  return { ...emptyManualBlock(order), type };
}

export function insertBlockAt(
  blocks: ManualBlockRow[],
  index: number,
  type: ManualBlockType,
): ManualBlockRow[] {
  const next = [...blocks];
  next.splice(index, 0, createManualBlock(type, String(index)));
  return syncBlockOrders(next);
}

export function blockPreviewLabel(
  block: ManualBlockRow,
  index: number,
): string {
  if (block.type === "image") {
    return block.imageUrl.trim() || `Image ${index + 1}`;
  }
  if (block.type === "divider") return "- Divider -";
  if (block.type === "link") {
    return block.text.trim() || block.href.trim() || `Link ${index + 1}`;
  }
  const text = block.text.trim();
  if (text)
    return `${block.type}: ${text.slice(0, 72)}${text.length > 72 ? "…" : ""}`;
  return `${block.type} block ${index + 1} (empty)`;
}

export function blockTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    h1: "Heading 1",
    h2: "Heading 2",
    h3: "Heading 3",
    p: "Paragraph",
    li: "List item",
    image: "Image",
    divider: "Divider",
    link: "Link",
  };
  return labels[type] ?? type;
}

/** Whether a block will survive buildManualPayload filtering. */
export function isSaveableBlock(block: ManualBlockRow): boolean {
  if (block.type === "image") return Boolean(block.imageUrl.trim());
  if (block.type === "divider") return true;
  if (block.type === "link") {
    return Boolean(block.text.trim() || block.href.trim());
  }
  return Boolean(block.text.trim());
}

export function pageHasSaveableBlocks(blocks: ManualBlockRow[]): boolean {
  return blocks.some(isSaveableBlock);
}

export function newNavGroupRow(existingCount: number) {
  const n = existingCount + 1;
  return {
    id: `group-${n}`,
    title: `New group ${n}`,
    order: String(existingCount),
    isVisible: true,
  };
}

export function newManualPageDraft(
  pageCount: number,
  navGroupId: string,
): ManualPageRow {
  return {
    _clientId: Math.random().toString(36).slice(2),
    slug: "",
    title: "",
    sidebarLabel: "",
    navGroupId,
    order: String(pageCount),
    isVisible: true,
    blocks: [createManualBlock("h1"), createManualBlock("p")],
  };
}
