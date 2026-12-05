import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { normalizePath } from "@/lib/urls/normalize";
import routeLastmodManifest from "./routeLastmodManifest.json";

const memoryCache = new Map<string, Date | undefined>();
let gitAvailable: boolean | null = null;

function isGitAvailable(): boolean {
  if (gitAvailable !== null) return gitAvailable;
  try {
    const gitDir = path.join(process.cwd(), ".git");
    if (!fs.existsSync(gitDir)) {
      gitAvailable = false;
      return false;
    }
    execSync("git --version", { stdio: "ignore" });
    gitAvailable = true;
  } catch {
    gitAvailable = false;
  }
  return gitAvailable;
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
 * Returns the genuine content-updated date for a given public route.
 * Prioritizes git commit history and CMS content updates, falling back to
 * the static build manifest or file modification time.
 * Never returns `new Date()` (the sitemap generation time).
 */
export function getRouteLastModified(routePath: string): Date | undefined {
  const norm = normalizePath(routePath);
  if (memoryCache.has(norm)) {
    return memoryCache.get(norm);
  }

  let dateStr: string | null = null;

  // 1. Try git commit date if git is available
  if (isGitAvailable()) {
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

  // 2. Fall back to static build-time manifest
  if (!dateStr) {
    const manifestDate = (routeLastmodManifest as Record<string, string>)[norm];
    if (manifestDate) {
      dateStr = manifestDate;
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
