import fs from "fs";
import path from "path";

/** Files that exist only on the marketing site `app/`, not the CMS app. */
const MARKETING_APP_MARKERS = [
  "pricing/page.tsx",
  "faq/page.tsx",
  "contact-us/page.tsx",
] as const;

function looksLikeMarketingApp(appDir: string): boolean {
  if (!fs.existsSync(appDir)) return false;
  return MARKETING_APP_MARKERS.some((rel) =>
    fs.existsSync(path.join(appDir, rel)),
  );
}

/**
 * Resolve the monorepo marketing `app/` directory.
 * Works when `process.cwd()` is the repo root, `apps/cms`, or Docker `/pinegenapp`.
 */
export function resolveMarketingAppDir(): string | null {
  const fromEnv = process.env.MARKETING_APP_DIR?.trim();
  if (fromEnv) {
    const resolved = path.resolve(fromEnv);
    if (looksLikeMarketingApp(resolved)) return resolved;
  }

  let dir = process.cwd();
  for (let depth = 0; depth < 8; depth++) {
    const candidate = path.join(dir, "app");
    if (looksLikeMarketingApp(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return null;
}
