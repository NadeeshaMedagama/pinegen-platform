/**
 * Shared plain-text normalizer and FAQ item validator for the schema platform (spec: Answer.text · S25).
 * Legacy `buildFaqPageSchema` was removed in Phase 9 once all FAQ routes moved to `SchemaPlatform`.
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

/** Opening and closing tags of block-level elements: the words on either side stay apart. */
const BLOCK_TAG =
  /<\/?(?:p|div|li|ul|ol|h[1-6]|tr|td|th|table|thead|tbody|tfoot|blockquote|section|article|header|footer|pre|hr|dd|dt|dl|figure|figcaption|nav|aside|form|fieldset|details|summary|main|address)\b[^>]*>/gi;

/** Decodes named and numeric HTML entities in one pass, so "&amp;lt;" becomes "&lt;", not "<". */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, body: string) => {
    if (body.startsWith("#")) {
      const isHex = body[1] === "x" || body[1] === "X";
      const code = isHex ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Removes Markdown syntax and keeps the readable text. */
function stripMarkdown(text: string): string {
  return text
    .replace(/^[ \t]{0,3}(?:```|~~~)[^\n]*$/gm, "") // code fences (the code itself stays)
    .replace(/^[ \t]{0,3}(?:[-*_][ \t]*){3,}$/gm, "") // horizontal rules
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "") // headings
    .replace(/^[ \t]{0,3}>[ \t]?/gm, "") // blockquotes
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, "") // list markers
    .replace(/^[ \t]*\|?[ \t]*:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)*\|?[ \t]*$/gm, "") // table separator rows
    .replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (_row, inner: string) => inner.replace(/\|/g, " ")) // table rows
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // images -> alt text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links -> link text
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1") // reference links -> link text
    .replace(/`([^`\n]+)`/g, "$1") // inline code
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "$1") // **bold**
    .replace(/(?<!\w)__(?=\S)([\s\S]*?\S)__(?!\w)/g, "$1") // __bold__ (not snake__case__names)
    .replace(/(?<![\w*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![\w*])/g, "$1") // *italic*
    .replace(/(?<![\w_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![\w_])/g, "$1") // _italic_ (not snake_case)
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, "$1"); // ~~strikethrough~~
}

/**
 * The one plain-text helper of the schema platform (spec: Answer.text · S25).
 * Removes HTML and Markdown, decodes entities and collapses every run of whitespace to one space.
 * Returns "" for anything that is not a string. Used by AnswerNode, ArticleNode and every other node that prints free text.
 */
export function toPlainText(input: unknown): string {
  if (typeof input !== "string" || input.length === 0) return "";
  return collapseWhitespace(stripMarkdown(htmlToText(input)));
}

/** Removes HTML (comments, scripts, styles, tags) and decodes entities. Line breaks stay; Markdown is untouched. */
function htmlToText(input: string): string {
  let text = input.replace(/\r\n?/g, "\n");
  text = text.replace(/<!--[\s\S]*?-->/g, " ");
  text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  text = text.replace(/<(https?:\/\/[^>\s]+)>/gi, "$1"); // Markdown autolinks keep their URL
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(BLOCK_TAG, "\n"); // block-level tags separate words
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, ""); // inline tags (b, a, span, …) vanish without a gap; "a < b" is not a tag
  return decodeEntities(text);
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** A number the writer typed at the start of a question: "1. " or "2) " (what stripMarkdown treats as a list marker). */
const LEADING_QUESTION_NUMBER = /^(\d+[.)])[ \t]+/;

/**
 * Plain text for an FAQ question. Same as toPlainText, except that a number the writer typed at the start stays:
 * "1. Is Pine Script AI reliable?" keeps its "1." (as on the live site), because on a question it numbers the
 * question rather than starting a Markdown list. Backticks, bold markers and HTML are still removed.
 * Used for the visible question AND for JSON-LD Question.name, so the page and the schema always match.
 */
export function toPlainQuestionText(input: unknown): string {
  if (typeof input !== "string" || input.length === 0) return "";
  const text = htmlToText(input).replace(/^\s+/, "");
  const number = LEADING_QUESTION_NUMBER.exec(text);
  if (!number) return collapseWhitespace(stripMarkdown(text));
  const question = collapseWhitespace(stripMarkdown(text.slice(number[0].length)));
  return question ? `${number[1]} ${question}` : "";
}

/**
 * Validates a single FAQ item for schema: non-empty question and answer.
 */
export function isValidFaqItem(item: { question?: unknown; answer?: unknown }): boolean {
  const q = item.question;
  const a = item.answer;
  return (
    typeof q === "string" &&
    q.trim().length > 0 &&
    typeof a === "string" &&
    a.trim().length > 0
  );
}
