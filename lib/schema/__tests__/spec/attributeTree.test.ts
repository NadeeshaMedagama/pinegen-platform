/** @jest-environment node */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ATTRIBUTE_TREE } from "@/lib/schema/spec/attributeTree";
import {
  DECIDE_RESOLUTIONS,
  EXPECTED_SPEC_COUNTS,
  assertSpecCounts,
  parseAttributeTree,
} from "@/lib/schema/spec/parseAttributeTree";

const html = readFileSync(resolve("docs/schema-platform/schema-attributes-tree.html"), "utf8");
const sha256 = createHash("sha256").update(html).digest("hex");

describe("the attribute tree as data (spec: Schema Attributes Tree v8)", () => {
  const fresh = parseAttributeTree(html, sha256);

  it("has 37 nodes and 191 rows: keep 34, fix 48, new 65, drop 30, skip 7, decide 7", () => {
    expect(EXPECTED_SPEC_COUNTS).toEqual({ nodes: 37, rows: 191, keep: 34, fix: 48, new: 65, drop: 30, skip: 7, decide: 7 });
    expect(fresh.counts).toEqual(EXPECTED_SPEC_COUNTS);
    expect(() => assertSpecCounts(fresh)).not.toThrow();
  });

  it("is what lib/schema/spec/attributeTree.ts holds: run `npx tsx scripts/schema/extract-attribute-tree.ts` if this fails", () => {
    expect(ATTRIBUTE_TREE).toEqual(fresh);
    expect(ATTRIBUTE_TREE.sourceSha256).toBe(sha256);
    expect(ATTRIBUTE_TREE.counts).toEqual(EXPECTED_SPEC_COUNTS);
  });

  it("has 6 groups and 31 nodes, and the spec version", () => {
    expect(ATTRIBUTE_TREE.nodes.filter((node) => node.kind === "group")).toHaveLength(6);
    expect(ATTRIBUTE_TREE.nodes.filter((node) => node.kind === "node")).toHaveLength(31);
    expect(ATTRIBUTE_TREE.specVersion).toBe("v8 · 20 Nov 2026");
  });

  it("numbers the rows 1 to 191 in document order", () => {
    const numbers = [...new Set(ATTRIBUTE_TREE.rows.map((row) => row.row))];
    expect(numbers).toEqual(Array.from({ length: 191 }, (_, index) => index + 1));
  });

  it("splits a cell that lists several properties into one row per property, with one number", () => {
    const creator = ATTRIBUTE_TREE.rows.find((row) => row.node === "SoftwareApplication" && row.property === "creator");
    const publisher = ATTRIBUTE_TREE.rows.find((row) => row.node === "SoftwareApplication" && row.property === "publisher");
    expect(creator?.row).toBeDefined();
    expect(creator?.row).toBe(publisher?.row);
    expect(ATTRIBUTE_TREE.rows.some((row) => row.property.includes(","))).toBe(
      ATTRIBUTE_TREE.rows.some((row) => row.kind !== "property" && row.property.includes(",")),
    );
  });

  describe("row kinds", () => {
    it("the rule rows are the five rules", () => {
      expect(ATTRIBUTE_TREE.rows.filter((row) => row.kind === "rule").map((row) => row.property).sort()).toEqual([
        "category ItemLists",
        "company accounts",
        "fallback Person",
        "hasPart per section",
        "owner rule",
      ]);
    });

    it("the template rows are the rows under Page templates and routes", () => {
      const templates = ATTRIBUTE_TREE.rows.filter((row) => row.kind === "template");
      expect(templates).toHaveLength(38);
      expect(new Set(templates.map((row) => row.group))).toEqual(new Set(["Page templates and routes"]));
    });

    it("the banned rows are the rows under Removed or not planned", () => {
      const banned = ATTRIBUTE_TREE.rows.filter((row) => row.kind === "banned");
      expect(banned).toHaveLength(23);
      expect(new Set(banned.map((row) => row.group))).toEqual(new Set(["Removed or not planned"]));
    });
  });

  describe("the 7 Decide rows are mapped with A4", () => {
    const decide = ATTRIBUTE_TREE.rows.filter((row) => row.status === "decide");

    it.each([
      ["WebSite", "alternateName", "D7", "off"],
      ["FAQPage", "owner rule", "D3", "print-when-owned"],
      ["Home", "FAQPage", "D3", "print-when-owned"],
      ["Pricing", "FAQPage", "D3", "print-when-owned"],
      ["Contact", "FAQPage", "D3", "print-when-owned"],
      ["Removed or not planned", "HowTo, HowToStep", "D4", "drop"],
      ["Removed or not planned", "Second product @id", "D2", "drop"],
    ])("%s · %s → %s (%s)", (node, property, decision, effect) => {
      const row = decide.find((candidate) => candidate.node === node && candidate.property === property);
      expect(row?.resolution).toMatchObject({ decision, effect });
      expect(row?.resolution?.note.length).toBeGreaterThan(0);
    });

    it("has exactly 7, and a resolution for each", () => {
      expect(decide).toHaveLength(7);
      expect(Object.keys(DECIDE_RESOLUTIONS)).toHaveLength(7);
      expect(ATTRIBUTE_TREE.rows.filter((row) => row.resolution !== undefined)).toHaveLength(7);
    });
  });

  it("reads issue codes, decision codes and branch notes", () => {
    const logo = ATTRIBUTE_TREE.rows.find((row) => row.node === "Organization" && row.property === "logo");
    expect(logo).toMatchObject({ status: "fix", issues: ["S15"], decisions: ["D7"], branch: { state: "part" } });
  });

  it("has plain text in every cell: no entities, no empty property or value", () => {
    for (const row of ATTRIBUTE_TREE.rows) {
      expect(row.property).not.toBe("");
      expect(row.value).not.toBe("");
      expect(`${row.property}${row.value}${row.source}`).not.toMatch(/&[a-z#0-9]+;/i);
    }
  });

  describe("fails loudly", () => {
    it("when the counts are wrong", () => {
      const broken = { ...fresh, counts: { ...fresh.counts, rows: 190, fix: 49 } };
      expect(() => assertSpecCounts(broken)).toThrow(/rows: expected 191, found 190[\s\S]*fix: expected 48, found 49/);
    });

    it("when a Decide row has no resolution", () => {
      const withNewDecideRow = html.replace('data-status="keep"', 'data-status="decide"');
      expect(() => parseAttributeTree(withNewDecideRow, sha256)).toThrow(/has no resolution in DECIDE_RESOLUTIONS/);
    });

    it("when a resolution has no Decide row", () => {
      const withoutDecideRows = html.replace(/data-status="decide"/g, 'data-status="keep"');
      expect(() => assertSpecCounts(parseAttributeTree(withoutDecideRows, sha256))).toThrow(/Decide resolutions without a Decide row/);
    });

    it("when the spec has no tree section", () => {
      expect(() => parseAttributeTree("<html></html>", sha256)).toThrow(/id="tree"/);
    });

    it("when a row has an unknown status", () => {
      expect(() => parseAttributeTree(html.replace('data-status="keep"', 'data-status="maybe"'), sha256)).toThrow(/unknown row status "maybe"/);
    });
  });
});

describe("parseAttributeTree on a small page", () => {
  const small = `<section id="tree"><details open><summary><span class="br-title">Page shell</span><span class="br-meta">every page</span></summary>
    <ul><li class="t-node"><details><summary><span class="ty">Thing</span><code class="nid">https://x.test/#thing</code><span class="cnts"><span class="cnt keep">1 keep</span></span></summary>
    <div class="attrs"><div class="attr" data-status="keep"><div class="p"><code>creator, publisher</code></div><div class="v">&rarr; <code>#organization</code> &amp; more</div><div class="s">fixed link</div>
    <div class="st"><span class="chip keep">Keep</span><a class="tag" href="#i-s1">S1</a><a class="tag dec" href="#d7">D7</a><span class="brt ok">done on a branch</span></div></div></div>
    </details></li></ul></details></section><section id="audit">`;

  it("reads nodes, groups, splits and every cell", () => {
    const tree = parseAttributeTree(small, "abc");
    expect(tree.nodes).toEqual([
      { name: "Page shell", kind: "group", group: null, id: null, note: "every page", rowCount: 0 },
      { name: "Thing", kind: "node", group: "Page shell", id: "https://x.test/#thing", note: null, rowCount: 1 },
    ]);
    expect(tree.rows).toHaveLength(2);
    expect(tree.rows.map((row) => row.property)).toEqual(["creator", "publisher"]);
    expect(tree.rows[0]).toEqual({
      row: 1,
      node: "Thing",
      group: "Page shell",
      property: "creator",
      status: "keep",
      kind: "property",
      value: "&rarr; #organization & more",
      source: "fixed link",
      issues: ["S1"],
      decisions: ["D7"],
      branch: { state: "ok", note: "done on a branch" },
    });
    expect(tree.counts).toMatchObject({ nodes: 2, rows: 1, keep: 1 });
    expect(tree.sourceSha256).toBe("abc");
  });
});
