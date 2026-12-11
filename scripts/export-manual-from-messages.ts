/**
 * Export Manual CMS payload from messages/en.json into data/manual-export.json.
 *
 * Usage: npm run cms:export-manual
 */

import fs from "fs";
import path from "path";
import { buildManualExportPayload } from "../lib/cms/build-manual-export";

const root = process.cwd();
const messagesPath = path.resolve(root, "messages", "en.json");
const outPath = path.resolve(root, "data", "manual-export.json");

function main(): void {
  if (!fs.existsSync(messagesPath)) {
    console.error(`\nMissing ${messagesPath}\n`);
    process.exit(1);
  }

  const messages = JSON.parse(fs.readFileSync(messagesPath, "utf8")) as Record<
    string,
    unknown
  >;
  const payload = buildManualExportPayload(messages);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify({ exportedAt: new Date().toISOString(), payload }, null, 2),
    "utf8",
  );

  const pages = payload.pages?.length ?? 0;
  const blocks =
    payload.pages?.reduce((n, p) => n + (p.blocks?.length ?? 0), 0) ?? 0;
  const images =
    payload.pages?.reduce(
      (n, p) => n + (p.blocks?.filter((b) => b.type === "image").length ?? 0),
      0,
    ) ?? 0;

  console.log(`\nWrote ${outPath}`);
  console.log(`  pages: ${pages}`);
  console.log(`  blocks: ${blocks}`);
  console.log(`  images: ${images}\n`);
}

main();
