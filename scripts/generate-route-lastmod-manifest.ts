import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { discoverSiteMapRoutesUncached } from "../app/lib/sitemap/discoverAppRoutesCore";
import { isPublicSitemapPath } from "../app/lib/sitemap/sitemapIndexability";
import { normalizePath } from "../lib/urls/normalize";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

process.chdir(root);

function git(command: string): string {
  try {
    return execSync(command, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

if (git("git rev-parse --is-shallow-repository") === "true") {
  console.error(
    "This is a shallow clone: git only has the newest commits, so it cannot tell when pages last changed. Run `git fetch --unshallow`, then try again.",
  );
  process.exit(1);
}

/** Date of the newest commit that added ("A") or modified ("M") the file. */
function lastCommitDate(file: string, diffFilter: "A" | "M"): string | null {
  return git(`git log -1 --diff-filter=${diffFilter} --format=%cI -- "${file}"`) || null;
}

function latestDate(...dates: (string | null | undefined)[]): string | null {
  let best: string | null = null;
  for (const date of dates) {
    if (!date || Number.isNaN(new Date(date).getTime())) continue;
    if (!best || new Date(date).getTime() > new Date(best).getTime()) best = date;
  }
  return best;
}

function resolvePageFile(routePath: string): string | null {
  const norm = normalizePath(routePath);
  const rel = norm === "/" ? "" : norm.replace(/^\//, "");

  const directCandidates = [
    path.join("app", rel, "page.tsx"),
    path.join("app", rel, "page.ts"),
    path.join("app", rel, "page.jsx"),
    path.join("app", rel, "page.js"),
  ];
  for (const c of directCandidates) {
    if (fs.existsSync(c)) return c;
  }

  if (norm.startsWith("/resources/")) {
    const resCandidate = path.join("app", "resources", "[slug]", "page.tsx");
    if (fs.existsSync(resCandidate)) return resCandidate;
  }

  if (norm.startsWith("/learn-in-depth/")) {
    const lidCandidate = path.join("app", "learn-in-depth", "[slug]", "page.tsx");
    if (fs.existsSync(lidCandidate)) return lidCandidate;
  }

  return null;
}

function getCmsUpdatedDate(routePath: string): string | null {
  const norm = normalizePath(routePath);
  const segments = norm.split("/").filter(Boolean);

  let pageKey = "home";
  let locale = "en";

  if (segments.length === 0) {
    pageKey = "home";
    locale = "en";
  } else if (segments.length === 1) {
    const first = segments[0]!;
    if (["pricing", "features"].includes(first)) {
      pageKey = first;
      locale = "en";
    } else {
      pageKey = "home";
      locale = first;
    }
  } else if (segments.length === 2) {
    if (segments[0] === "help-center") {
      if (segments[1] === "contact-us") pageKey = "contact";
      else if (segments[1] === "frequently-asked-questions") pageKey = "faq";
      else if (segments[1] === "user-manual") pageKey = "manual";
      locale = "en";
    } else {
      locale = segments[0]!;
      pageKey = segments[1]!;
      if (pageKey === "contact-us") pageKey = "contact";
      else if (pageKey === "frequently-asked-questions") pageKey = "faq";
      else if (pageKey === "user-manual") pageKey = "manual";
    }
  }

  const cmsFile = path.join("data", `cms-${pageKey}.json`);
  if (fs.existsSync(cmsFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(cmsFile, "utf8"));
      const localeData = data?.data?.[locale];
      if (localeData?.updatedAt) {
        return localeData.updatedAt;
      }
    } catch {}
  }

  return null;
}

const routes = discoverSiteMapRoutesUncached()
  .map((r) => normalizePath(r.path))
  .filter(isPublicSitemapPath);

const outPath = path.join(root, "app", "lib", "sitemap", "routeLastmodManifest.json");

let previousManifest: Record<string, string> = {};
try {
  previousManifest = JSON.parse(fs.readFileSync(outPath, "utf8"));
} catch {}

const manifest: Record<string, string> = {};

for (const route of routes) {
  const file = resolvePageFile(route);

  // The commit that added a page file is not a content edit: this repository's
  // history restarted in December 2026, when every file was committed again.
  // So a date already in the manifest is kept unless a later edit commit or
  // CMS update is found, and the commit that added the file only dates a new page.
  let bestDate = latestDate(
    previousManifest[route],
    file ? lastCommitDate(file, "M") : null,
    getCmsUpdatedDate(route),
  );

  if (!bestDate && file) {
    bestDate = lastCommitDate(file, "A");
  }

  if (!bestDate && file && fs.existsSync(file)) {
    bestDate = fs.statSync(file).mtime.toISOString();
  }

  if (bestDate) {
    manifest[route] = bestDate;
  }
}

fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`Wrote ${Object.keys(manifest).length} route lastmod entries to ${path.relative(root, outPath)}`);
