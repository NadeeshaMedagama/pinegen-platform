import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { normalizePath } from "@/lib/urls/normalize";
import routeLastmodManifest from "./routeLastmodManifest.json";

const memoryCache = new Map<string, Date | undefined>();
let fullGitHistory: boolean | null = null;

/**
 * True in a git checkout with full history. A shallow clone (what
 * actions/checkout makes by default in CI) only has the newest commit, so
 * `git log` would give every page that commit's date.
 */
function hasFullGitHistory(): boolean {
  if (fullGitHistory !== null) return fullGitHistory;
  try {
    const gitDir = path.join(process.cwd(), ".git");
    if (!fs.existsSync(gitDir)) {
      fullGitHistory = false;
      return false;
    }
    const shallow = execSync("git rev-parse --is-shallow-repository", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    fullGitHistory = shallow === "false";
  } catch {
    fullGitHistory = false;
  }
  return fullGitHistory;
}

function resolvePageFileForRoute(routePath: string): string | null {
  const norm = normalizePath(routePath);
  const rel = norm === "/" ? "" : norm.replace(/^\//, "");

  const directCandidates = [
    path.join(process.cwd(), "app", rel, "page.tsx"),
    path.join(process.cwd(), "app", rel, "page.ts"),
    path.join(process.cwd(), "app", rel, "page.jsx"),
    path.join(process.cwd(), "app", rel, "page.js"),
  ];
  for (const c of directCandidates) {
    if (fs.existsSync(c)) return c;
  }

  if (norm.startsWith("/resources/")) {
    const resCandidate = path.join(
      process.cwd(),
      "app",
      "resources",
      "[slug]",
      "page.tsx",
    );
    if (fs.existsSync(resCandidate)) return resCandidate;
  }

  if (norm.startsWith("/learn-in-depth/")) {
    const lidCandidate = path.join(
      process.cwd(),
      "app",
      "learn-in-depth",
      "[slug]",
      "page.tsx",
    );
    if (fs.existsSync(lidCandidate)) return lidCandidate;
  }

  return null;
}

/**
 * Returns the date a public route's content last changed, for the sitemap.
 * 1. routeLastmodManifest.json, written by `npm run sitemap:generate-lastmod`
 *    from git history and CMS update dates. It is committed, so tests, CI,
 *    builds and production all give the same dates.
 * 2. For a route that is not in the manifest yet: the last commit of its
 *    page file, when the checkout has full git history.
 * 3. The page file's modification time.
 * Never returns `new Date()` (the sitemap generation time).
 */
export function getRouteLastModified(routePath: string): Date | undefined {
  const norm = normalizePath(routePath);
  if (memoryCache.has(norm)) {
    return memoryCache.get(norm);
  }

  // 1. Committed manifest
  let dateStr: string | null =
    (routeLastmodManifest as Record<string, string>)[norm] || null;

  // 2. Git commit date of the page file
  if (!dateStr && hasFullGitHistory()) {
    const file = resolvePageFileForRoute(norm);
    if (file) {
      try {
        const raw = execSync(`git log -1 --format=%cI -- "${file}"`, {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        if (raw) {
          dateStr = raw;
        }
      } catch {}
    }
  }

  // 3. Fall back to file stat mtime if file exists on disk
  if (!dateStr) {
    const file = resolvePageFileForRoute(norm);
    if (file && fs.existsSync(file)) {
      try {
        const stat = fs.statSync(file);
        dateStr = stat.mtime.toISOString();
      } catch {}
    }
  }

  if (!dateStr) {
    memoryCache.set(norm, undefined);
    return undefined;
  }

  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    memoryCache.set(norm, undefined);
    return undefined;
  }

  memoryCache.set(norm, d);
  return d;
}
