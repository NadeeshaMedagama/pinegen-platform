import type { ManualCmsBlock, ManualCmsBlockType } from "./types";
import type { ManualPageImage } from "./manual-page-manifest";

const SKIP_KEYS = new Set([
  "linkUrl",
  "descriptionLink",
  "linkText",
  "url",
]);

const HEADING_KEYS = new Set(["title", "subtitle"]);
const PARAGRAPH_KEYS = new Set([
  "description",
  "intro",
  "note",
  "conclusion",
  "generate",
  "includeNote",
]);
const PARAGRAPH_PREFIXES = ["description", "paragraph", "intro", "step", "item"];

function isParagraphKey(key: string): boolean {
  if (PARAGRAPH_KEYS.has(key)) return true;
  return PARAGRAPH_PREFIXES.some(
    (p) => key.startsWith(p) && !key.endsWith("Bold") && !key.endsWith("After"),
  );
}

function isListItemKey(key: string): boolean {
  return (
    /^item\d/i.test(key) ||
    /^step\d/i.test(key) ||
    /^tip\d/i.test(key) ||
    /^feature\d/i.test(key) ||
    /^example\d/i.test(key) ||
    /^includeItem\d/i.test(key) ||
    key === "generate" ||
    key === "monthlyBasic" ||
    key === "monthlyPro" ||
    key === "monthlyBusiness" ||
    key === "yearlyBasic" ||
    key === "yearlyPro" ||
    key === "yearlyBusiness"
  );
}

function mergeCompoundField(
  obj: Record<string, unknown>,
  baseKey: string,
): string | null {
  const direct = obj[baseKey];
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const before = obj[`${baseKey}Before`];
  const bold = obj[`${baseKey}Bold`];
  const bold2 = obj[`${baseKey}Bold2`];
  const middle = obj[`${baseKey}Middle`];
  const after = obj[`${baseKey}After`];

  if (
    before !== undefined ||
    bold !== undefined ||
    bold2 !== undefined ||
    middle !== undefined ||
    after !== undefined
  ) {
    let s = "";
    if (typeof before === "string") s += before;
    if (typeof bold === "string") s += `**${bold}**`;
    if (typeof middle === "string") s += middle;
    if (typeof bold2 === "string") s += `**${bold2}**`;
    if (typeof after === "string") s += after;
    const out = s.trim();
    return out || null;
  }
  return null;
}

function headingType(depth: number): ManualCmsBlockType {
  if (depth <= 0) return "h1";
  if (depth === 1) return "h2";
  return "h3";
}

function pushBlock(blocks: ManualCmsBlock[], block: Omit<ManualCmsBlock, "order">) {
  blocks.push({ ...block, order: blocks.length });
}

function flattenPricingDescription(
  obj: Record<string, unknown>,
  blocks: ManualCmsBlock[],
): void {
  const desc = obj.description;
  const linkUrl = obj.linkUrl;
  if (typeof desc !== "string" || !desc.trim()) return;
  const text = desc
    .replace(/<link>/g, "[")
    .replace(/<\/link>/g, `](${typeof linkUrl === "string" ? linkUrl : ""})`);
  pushBlock(blocks, { type: "p", text: text.trim() });
}

function flattenLabelDescPairs(
  obj: Record<string, unknown>,
  blocks: ManualCmsBlock[],
  depth: number,
): void {
  const handled = new Set<string>();
  for (const key of Object.keys(obj)) {
    if (handled.has(key)) continue;
    const descKey = `${key}Desc`;
    if (key in obj && descKey in obj) {
      const label = typeof obj[key] === "string" ? obj[key] : "";
      const desc = typeof obj[descKey] === "string" ? obj[descKey] : "";
      if (label || desc) {
        pushBlock(blocks, {
          type: "li",
          text: desc ? `**${label}** - ${desc}` : `**${label}**`,
        });
      }
      handled.add(key);
      handled.add(descKey);
      continue;
    }
    const subKeys = ["generate", "fix", "explain", "chat"];
    if (subKeys.includes(key)) {
      const descKey2 = `${key}Desc`;
      if (descKey2 in obj) {
        const label = typeof obj[key] === "string" ? obj[key] : "";
        const desc = typeof obj[descKey2] === "string" ? obj[descKey2] : "";
        pushBlock(blocks, { type: "li", text: `**${label}** ${desc}`.trim() });
        handled.add(key);
        handled.add(descKey2);
      }
    }
  }
}

function flattenObject(
  node: Record<string, unknown>,
  blocks: ManualCmsBlock[],
  depth: number,
): void {
  if ("description" in node && typeof node.description === "string") {
    if (node.description.includes("<link>")) {
      flattenPricingDescription(node, blocks);
    } else if (node.description.trim()) {
      pushBlock(blocks, { type: "p", text: node.description.trim() });
    }
  }

  if (typeof node.title === "string" && node.title.trim()) {
    pushBlock(blocks, { type: headingType(depth), text: node.title.trim() });
  }

  if (typeof node.subtitle === "string" && node.subtitle.trim()) {
    pushBlock(blocks, { type: "p", text: `**${node.subtitle.trim()}**` });
  }

  flattenLabelDescPairs(node, blocks, depth);

  const compoundBases = new Set<string>();
  for (const key of Object.keys(node)) {
    const m = key.match(/^(.+?)(Before|Bold2?|Middle|After)$/);
    if (m) compoundBases.add(m[1]);
  }

  const processed = new Set<string>(["title", "subtitle", "description", "linkUrl"]);

  for (const base of compoundBases) {
    const merged = mergeCompoundField(node, base);
    if (merged) {
      const type: ManualCmsBlockType = /^step\d/i.test(base)
        ? "li"
        : isListItemKey(base)
          ? "li"
          : "p";
      pushBlock(blocks, { type, text: merged });
      processed.add(base);
      processed.add(`${base}Before`);
      processed.add(`${base}Bold`);
      processed.add(`${base}Bold2`);
      processed.add(`${base}Middle`);
      processed.add(`${base}After`);
    }
  }

  for (const [key, val] of Object.entries(node)) {
    if (processed.has(key) || SKIP_KEYS.has(key)) continue;
    if (key.endsWith("Desc")) continue;
    if (compoundBases.has(key)) continue;

    if (typeof val === "string") {
      const text = val.trim();
      if (!text) continue;
      if (HEADING_KEYS.has(key)) continue;
      if (isListItemKey(key)) {
        pushBlock(blocks, { type: "li", text });
      } else if (isParagraphKey(key)) {
        pushBlock(blocks, { type: "p", text });
      } else if (key === "monthlyTitle" || key === "yearlyTitle") {
        pushBlock(blocks, { type: "h3", text });
      } else if (key === "yearlyNote") {
        pushBlock(blocks, { type: "p", text: `*${text}*` });
      } else {
        pushBlock(blocks, { type: "p", text });
      }
      continue;
    }

    if (val && typeof val === "object" && !Array.isArray(val)) {
      const child = val as Record<string, unknown>;
      if ("linkUrl" in child && "descriptionLink" in child) {
        const linkText =
          typeof child.descriptionLink === "string"
            ? child.descriptionLink
            : "link";
        const href =
          typeof child.linkUrl === "string" ? child.linkUrl : undefined;
        const descParts: string[] = [];
        for (const [ck, cv] of Object.entries(child)) {
          if (ck === "linkUrl" || ck === "descriptionLink" || ck === "title")
            continue;
          if (typeof cv === "string" && cv.trim()) descParts.push(cv.trim());
        }
        if (typeof child.title === "string" && child.title.trim()) {
          pushBlock(blocks, { type: "li", text: `**${child.title.trim()}**` });
        }
        const body = descParts.join(" ");
        if (body && href) {
          pushBlock(blocks, {
            type: "p",
            text: `${body} [${linkText}](${href})`,
          });
        } else if (body) {
          pushBlock(blocks, { type: "p", text: body });
        }
        continue;
      }
      flattenObject(child, blocks, depth + 1);
    }
  }
}

/** Flatten a manual content object (one page or subsection) into ordered blocks. */
export function flattenManualContent(
  content: Record<string, unknown> | undefined,
  options?: { rootHeading?: ManualCmsBlockType },
): ManualCmsBlock[] {
  if (!content || typeof content !== "object") return [];
  const blocks: ManualCmsBlock[] = [];
  const rootType = options?.rootHeading ?? "h1";

  if (typeof content.title === "string" && content.title.trim()) {
    pushBlock(blocks, { type: rootType, text: content.title.trim() });
  }
  if (typeof content.description === "string" && content.description.trim()) {
    if (content.description.includes("<link>")) {
      flattenPricingDescription(content, blocks);
    } else {
      pushBlock(blocks, { type: "p", text: content.description.trim() });
    }
  }

  const rest = { ...content };
  delete rest.title;
  delete rest.description;
  flattenObject(rest, blocks, 1);

  return blocks.map((b, i) => ({ ...b, order: i }));
}

function findInsertIndex(
  blocks: ManualCmsBlock[],
  hint: string | undefined,
  lastIndex: number,
): number {
  if (!hint) return blocks.length;
  const lower = hint.toLowerCase();
  for (let i = lastIndex; i < blocks.length; i++) {
    const text = blocks[i].text?.toLowerCase() ?? "";
    if (text.includes(lower)) return i + 1;
  }
  return blocks.length;
}

/** Insert image blocks at positions derived from heading hints. */
export function insertManualImages(
  blocks: ManualCmsBlock[],
  images: ManualPageImage[] | undefined,
): ManualCmsBlock[] {
  if (!images?.length) return blocks.map((b, i) => ({ ...b, order: i }));

  const result = [...blocks];
  let searchFrom = 0;

  for (const img of images) {
    const at = findInsertIndex(result, img.insertAfterTitle, searchFrom);
    result.splice(at, 0, {
      type: "image",
      imageUrl: img.url,
      imageAlt: img.alt,
      order: at,
    });
    searchFrom = at + 1;
  }

  return result.map((b, i) => ({ ...b, order: i }));
}

/** Merge multiple content keys into one page block list. */
export function flattenManualPageBlocks(
  contentRoot: Record<string, Record<string, unknown>> | undefined,
  contentKeys: string[],
  images?: ManualPageImage[],
): ManualCmsBlock[] {
  const blocks: ManualCmsBlock[] = [];

  for (let i = 0; i < contentKeys.length; i++) {
    const key = contentKeys[i];
    const section = contentRoot?.[key];
    if (!section) continue;

    if (i > 0) {
      pushBlock(blocks, { type: "divider" });
    }

    const sectionBlocks = flattenManualContent(section, {
      rootHeading: i === 0 ? "h1" : "h2",
    });
    for (const b of sectionBlocks) {
      pushBlock(blocks, b);
    }
  }

  return insertManualImages(blocks, images);
}
