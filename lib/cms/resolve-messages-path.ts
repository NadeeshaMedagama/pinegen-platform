import fs from "fs";
import path from "path";

/** Resolve `messages/{file}` for monorepo layouts (root app vs apps/cms). */
export function resolveMessagesFilePath(file: string): string | null {
  const candidates = [
    path.join(process.cwd(), "messages", file),
    path.join(process.cwd(), "..", "..", "messages", file),
    path.join(__dirname, "..", "..", "messages", file),
  ];

  for (const abs of candidates) {
    try {
      if (fs.existsSync(abs)) return abs;
    } catch {
      /* try next candidate */
    }
  }

  return null;
}
