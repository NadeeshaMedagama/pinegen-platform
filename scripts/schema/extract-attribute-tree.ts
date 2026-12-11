/**
 * Turns the spec HTML into data: reads docs/schema-platform/schema-attributes-tree.html and writes
 * lib/schema/spec/attributeTree.ts. Fails loudly unless the tree has 37 nodes and 191 rows
 * (keep 34, fix 48, new 65, drop 30, skip 7, decide 7) and every Decide row is settled by A4.
 *
 * Run: npx tsx scripts/schema/extract-attribute-tree.ts
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { assertSpecCounts, parseAttributeTree } from "@/lib/schema/spec/parseAttributeTree";

const SPEC_FILE = "docs/schema-platform/schema-attributes-tree.html";
const OUTPUT_FILE = "lib/schema/spec/attributeTree.ts";

function main(): void {
  const html = readFileSync(resolve(SPEC_FILE), "utf8");
  const sha256 = createHash("sha256").update(html).digest("hex");
  const tree = parseAttributeTree(html, sha256);
  assertSpecCounts(tree);

  const header = [
    "// GENERATED FILE. Do not edit.",
    "// Rebuild it with: npx tsx scripts/schema/extract-attribute-tree.ts",
    `// Source: ${SPEC_FILE} (${tree.specVersion}, sha256 ${sha256})`,
    'import type { AttributeTree } from "@/lib/schema/spec/attributeTreeTypes";',
    "",
  ].join("\n");
  writeFileSync(resolve(OUTPUT_FILE), `${header}\nexport const ATTRIBUTE_TREE: AttributeTree = ${JSON.stringify(tree, null, 2)};\n`);

  const { counts } = tree;
  console.log(`${OUTPUT_FILE} written from ${tree.specVersion}`);
  console.log(`  nodes ${counts.nodes} · rows ${counts.rows} (keep ${counts.keep}, fix ${counts.fix}, new ${counts.new}, drop ${counts.drop}, skip ${counts.skip}, decide ${counts.decide})`);
  console.log(`  property rows ${tree.rows.length} (a cell that lists several properties gives one row per property)`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
