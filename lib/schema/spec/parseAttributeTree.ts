/**
 * Reads the attribute tree out of the spec HTML (docs/schema-platform/schema-attributes-tree.html, section #tree up to
 * #audit) and returns it as data. Pure: no file access. scripts/schema/extract-attribute-tree.ts writes the result to
 * lib/schema/spec/attributeTree.ts, and a test proves that file is up to date.
 *
 * Structure of the HTML: each node is a <details> whose <summary> holds the node name and @id. Each row is
 * <div class="attr" data-status="…"> with child divs .p (property), .v (value or rule), .s (source) and
 * .st (status chip, issue tags S/E/R/N, decision tags D, branch note).
 */
import type {
  AttributeTree,
  BranchNote,
  DecideResolution,
  SpecCounts,
  SpecNode,
  SpecRow,
  SpecRowKind,
  SpecStatus,
} from "@/lib/schema/spec/attributeTreeTypes";

/** The counts the spec must have; the extractor fails loudly on any other number. */
export const EXPECTED_SPEC_COUNTS: SpecCounts = {
  nodes: 37,
  rows: 191,
  keep: 34,
  fix: 48,
  new: 65,
  drop: 30,
  skip: 7,
  decide: 7,
};

const STATUSES: readonly SpecStatus[] = ["keep", "fix", "new", "drop", "skip", "decide"];
const TEMPLATES_GROUP = "Page templates and routes";
const BANNED_GROUP = "Removed or not planned";
const RULE_PROPERTIES: readonly string[] = [
  "owner rule",
  "category ItemLists",
  "fallback Person",
  "hasPart per section",
  "company accounts",
];

const D3: Omit<DecideResolution, "note"> = { decision: "D3", effect: "print-when-owned" };

/** The 7 Decide rows and how A4 settles each one. A Decide row without an entry here makes the extractor fail. */
export const DECIDE_RESOLUTIONS: Readonly<Record<string, DecideResolution>> = {
  "WebSite|alternateName": {
    decision: "D7",
    effect: "off",
    note: "WebSite alternateName stays off; WEBSITE_ALTERNATE_NAME_ENABLED in lib/schema/config/brand.ts turns it on later.",
  },
  "FAQPage|owner rule": {
    ...D3,
    note: "An FAQPage is printed only on the URL that owns the FAQ set; a regional page that repeats the same English FAQ prints none.",
  },
  "Home|FAQPage": { ...D3, note: "Home prints its FAQPage only where it owns the FAQ set." },
  "Pricing|FAQPage": { ...D3, note: "Pricing prints its FAQPage only where it owns the FAQ set." },
  "Contact|FAQPage": { ...D3, note: "Contact prints its FAQPage only where it owns the FAQ set." },
  "Removed or not planned|HowTo, HowToStep": {
    decision: "D4",
    effect: "drop",
    note: "HowTo and HowToStep are removed everywhere, posts and guides included.",
  },
  "Removed or not planned|Second product @id": {
    decision: "D2",
    effect: "drop",
    note: "There is one product @id: the site-wide /#softwareapplication.",
  },
};

/** One <details> while it is being read. */
interface OpenNode {
  name: string;
  kind: "group" | "node";
  group: string | null;
  id: string | null;
  note: string | null;
  rowCount: number;
}

interface OpenRow {
  status: SpecStatus;
  property: string;
  value: string;
  source: string;
  issues: string[];
  decisions: string[];
  branch?: BranchNote;
}

type SummaryField = "title" | "meta" | "type" | "when" | "id" | "skip";
type RowCell = "p" | "v" | "s" | "st";
type StatusField = { kind: "issue" | "decision" | "chip" | "branch"; branchState?: BranchNote["state"]; text: string };

const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body.startsWith("#")) {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

function tidy(text: string): string {
  return decode(text).replace(/\s+/g, " ").trim();
}

function classOf(attributes: string): string {
  return /class="([^"]*)"/.exec(attributes)?.[1] ?? "";
}

function kindOf(node: OpenNode, property: string): SpecRowKind {
  if (node.group === TEMPLATES_GROUP) return "template";
  if (node.group === BANNED_GROUP) return "banned";
  return RULE_PROPERTIES.includes(property) ? "rule" : "property";
}

/**
 * Parses the #tree section. Rows whose .p cell lists several properties ("creator, publisher") become one SpecRow per
 * property, all with the same row number. Throws when a Decide row has no resolution.
 */
export function parseAttributeTree(html: string, sourceSha256: string): AttributeTree {
  const start = html.indexOf('id="tree"');
  const end = html.indexOf('id="audit"', start);
  if (start === -1 || end === -1) throw new Error('the spec has no section id="tree" followed by id="audit"');

  const nodes: OpenNode[] = [];
  const open: OpenNode[] = [];
  const rows: SpecRow[] = [];
  let rowNumber = 0;

  let inSummary = false;
  let summaryField: SummaryField | null = null;
  let spanDepth = 0;
  const summary: Record<"title" | "meta" | "type" | "when" | "id", string> = { title: "", meta: "", type: "", when: "", id: "" };

  let row: OpenRow | null = null;
  let rowDepth = 0;
  let cell: RowCell | null = null;
  let cellText: Record<RowCell, string> = { p: "", v: "", s: "", st: "" };
  let statusField: StatusField | null = null;

  const finishRow = (): void => {
    const node = open[open.length - 1];
    if (row === null || node === undefined) throw new Error("a spec row is outside every <details>");
    rowNumber += 1;
    node.rowCount += 1;
    const property = tidy(cellText.p);
    const kind = kindOf(node, property);
    const properties = kind === "property" ? property.split(",").map((part) => part.trim()).filter(Boolean) : [property];
    for (const name of properties) {
      const resolution = row.status === "decide" ? DECIDE_RESOLUTIONS[`${node.name}|${name}`] : undefined;
      if (row.status === "decide" && resolution === undefined) {
        throw new Error(`the Decide row "${node.name} · ${name}" has no resolution in DECIDE_RESOLUTIONS (A4)`);
      }
      rows.push({
        row: rowNumber,
        node: node.name,
        group: node.group ?? node.name,
        property: name,
        status: row.status,
        kind,
        value: tidy(cellText.v),
        source: tidy(cellText.s),
        issues: [...row.issues],
        decisions: [...row.decisions],
        ...(row.branch ? { branch: row.branch } : {}),
        ...(resolution ? { resolution } : {}),
      });
    }
    row = null;
  };

  const commitStatusField = (): void => {
    if (statusField === null || row === null) return;
    const text = tidy(statusField.text);
    if (statusField.kind === "issue" && text) row.issues.push(text);
    if (statusField.kind === "decision" && text) row.decisions.push(text);
    if (statusField.kind === "branch" && text) row.branch = { state: statusField.branchState ?? "part", note: text };
    statusField = null;
  };

  for (const match of html.slice(start, end).matchAll(TOKEN)) {
    const [token, closing, rawTag, attributes, text] = match;
    if (text !== undefined) {
      if (summaryField !== null && summaryField !== "skip") summary[summaryField] += text;
      else if (row !== null && cell !== null) {
        if (cell === "st") {
          if (statusField !== null) statusField.text += text;
        } else cellText[cell] += text;
      }
      continue;
    }
    if (token.startsWith("<!--")) continue;
    const tag = rawTag.toLowerCase();
    const isClose = closing === "/";
    const cls = classOf(attributes ?? "");

    if (tag === "details") {
      if (!isClose) {
        const node: OpenNode = { name: "", kind: "node", group: null, id: null, note: null, rowCount: 0 };
        open.push(node);
        nodes.push(node);
      } else {
        open.pop();
      }
    } else if (tag === "summary") {
      inSummary = !isClose;
      if (!isClose) {
        summary.title = summary.meta = summary.type = summary.when = summary.id = "";
      } else {
        const node = open[open.length - 1];
        if (node === undefined) throw new Error("a <summary> is outside every <details>");
        const isGroup = tidy(summary.title) !== "";
        node.kind = isGroup ? "group" : "node";
        node.name = tidy(isGroup ? summary.title : summary.type);
        node.id = tidy(summary.id) || null;
        node.note = tidy(isGroup ? summary.meta : summary.when) || null;
        const parentGroup = [...open].reverse().find((candidate, index) => index > 0 && candidate.kind === "group");
        node.group = isGroup ? null : (parentGroup?.name ?? null);
        summaryField = null;
      }
    } else if (inSummary && tag === "span") {
      if (summaryField === "skip") {
        spanDepth += isClose ? -1 : 1;
        if (spanDepth === 0) summaryField = null;
      } else if (!isClose) {
        if (cls.includes("br-title")) summaryField = "title";
        else if (cls.includes("br-meta")) summaryField = "meta";
        else if (cls.split(" ").includes("ty")) summaryField = "type";
        else if (cls.includes("when")) summaryField = "when";
        else if (cls.includes("cnts")) {
          summaryField = "skip";
          spanDepth = 1;
        }
      } else if (summaryField !== null) {
        summaryField = null;
      }
    } else if (inSummary && tag === "code") {
      if (!isClose && cls.includes("nid")) summaryField = "id";
      else if (isClose && summaryField === "id") summaryField = null;
    } else if (tag === "div") {
      if (!isClose) {
        const status = /data-status="([^"]*)"/.exec(attributes ?? "")?.[1];
        if (row === null && cls.split(" ").includes("attr") && status !== undefined) {
          if (!STATUSES.includes(status as SpecStatus)) throw new Error(`unknown row status "${status}"`);
          row = { status: status as SpecStatus, property: "", value: "", source: "", issues: [], decisions: [] };
          rowDepth = 1;
          cell = null;
          cellText = { p: "", v: "", s: "", st: "" };
        } else if (row !== null) {
          rowDepth += 1;
          const name = cls.split(" ")[0];
          if (rowDepth === 2 && (name === "p" || name === "v" || name === "s" || name === "st")) cell = name;
        }
      } else if (row !== null) {
        rowDepth -= 1;
        if (rowDepth === 1) {
          commitStatusField();
          cell = null;
        } else if (rowDepth === 0) {
          finishRow();
        }
      }
    } else if (row !== null && cell === "st" && (tag === "a" || tag === "span")) {
      if (!isClose) {
        if (tag === "a" && cls.split(" ").includes("tag")) {
          statusField = { kind: cls.split(" ").includes("dec") ? "decision" : "issue", text: "" };
        } else if (tag === "span" && cls.split(" ").includes("chip")) {
          statusField = { kind: "chip", text: "" };
        } else if (tag === "span" && cls.split(" ").includes("brt")) {
          const state = cls.split(" ").includes("ok") ? "ok" : cls.split(" ").includes("bad") ? "bad" : "part";
          statusField = { kind: "branch", branchState: state, text: "" };
        }
      } else {
        commitStatusField();
      }
    }
  }

  const counts = countRows(nodes.length, rows);
  return {
    specVersion: /v\d+\s*·\s*\d{1,2} [A-Z][a-z]+ \d{4}/.exec(html)?.[0] ?? "unknown",
    sourceSha256,
    counts,
    nodes: nodes.map(
      (node): SpecNode => ({ name: node.name, kind: node.kind, group: node.group, id: node.id, note: node.note, rowCount: node.rowCount }),
    ),
    rows,
  };
}

function countRows(nodeCount: number, rows: readonly SpecRow[]): SpecCounts {
  const seen = new Map<number, SpecStatus>();
  for (const row of rows) seen.set(row.row, row.status);
  const byStatus = (status: SpecStatus): number => [...seen.values()].filter((value) => value === status).length;
  return {
    nodes: nodeCount,
    rows: seen.size,
    keep: byStatus("keep"),
    fix: byStatus("fix"),
    new: byStatus("new"),
    drop: byStatus("drop"),
    skip: byStatus("skip"),
    decide: byStatus("decide"),
  };
}

/** Throws unless the tree has exactly 37 nodes and 191 rows (keep 34, fix 48, new 65, drop 30, skip 7, decide 7). */
export function assertSpecCounts(tree: AttributeTree): void {
  const problems = (Object.keys(EXPECTED_SPEC_COUNTS) as (keyof SpecCounts)[])
    .filter((key) => tree.counts[key] !== EXPECTED_SPEC_COUNTS[key])
    .map((key) => `${key}: expected ${EXPECTED_SPEC_COUNTS[key]}, found ${tree.counts[key]}`);
  const unused = Object.keys(DECIDE_RESOLUTIONS).filter(
    (key) => !tree.rows.some((row) => `${row.node}|${row.property}` === key && row.status === "decide"),
  );
  if (unused.length > 0) problems.push(`Decide resolutions without a Decide row: ${unused.join(", ")}`);
  if (problems.length > 0) throw new Error(`the attribute tree does not have the expected shape:\n  ${problems.join("\n  ")}`);
}
