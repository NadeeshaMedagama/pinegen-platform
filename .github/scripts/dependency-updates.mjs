#!/usr/bin/env node
// Helpers for .github/workflows/dependency-updates.yml.
//
//   node .github/scripts/dependency-updates.mjs updatable
//     Prints the name of every package in package-lock.json (direct and
//     transitive), for `npm update <names>`. Left out: the workspaces
//     themselves, and packages that the root or a workspace pins to something
//     other than a semver range, such as the "latest" dist-tag, because
//     `npm update` would jump those to a new major version.
//
//   node .github/scripts/dependency-updates.mjs report <outdated.json> <audit.json>
//     Prints a Markdown report of what is still outdated and of npm audit
//     results, for the pull request body.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function listDirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

function manifests() {
  const rootPkg = readJson(join(root, "package.json"), {});
  const result = [rootPkg];
  for (const pattern of rootPkg.workspaces ?? []) {
    // This repository only uses "dir/*" and "dir/name" workspace patterns.
    const dirs = pattern.endsWith("/*")
      ? listDirs(join(root, pattern.slice(0, -2))).map((name) => join(pattern.slice(0, -2), name))
      : [pattern];
    for (const dir of dirs) {
      const file = join(root, dir, "package.json");
      if (existsSync(file)) result.push(readJson(file, {}));
    }
  }
  return result;
}

// "^1.2.3", "~2.2.1", ">=1 <2", "1.x" are ranges; "latest", "file:..", "npm:.." are not.
const isSemverRange = (spec) =>
  typeof spec === "string" && /\d/.test(spec) && /^[\s^~<>=v\d.*xX|-]+$/.test(spec);

function updatable() {
  const all = manifests();
  const workspaceNames = new Set(all.map((manifest) => manifest.name));
  const pinned = new Set();
  for (const manifest of all) {
    for (const field of ["dependencies", "devDependencies", "optionalDependencies"]) {
      for (const [name, spec] of Object.entries(manifest[field] ?? {})) {
        if (!isSemverRange(spec)) pinned.add(name);
      }
    }
  }

  const lock = readJson(join(root, "package-lock.json"), {});
  const marker = "node_modules/";
  const names = new Set();
  for (const [location, entry] of Object.entries(lock.packages ?? {})) {
    if (!location.includes(marker) || entry?.link) continue;
    // npm matches update names against the folder name (an alias, if any).
    const name = location.slice(location.lastIndexOf(marker) + marker.length);
    if (!workspaceNames.has(name) && !pinned.has(name)) names.add(name);
  }
  if (names.size === 0) {
    console.error("No packages found in package-lock.json.");
    process.exit(1);
  }
  console.log([...names].sort().join("\n"));
}

function report(outdatedFile, auditFile) {
  const outdated = readJson(outdatedFile, {});
  const audit = readJson(auditFile, {});
  const majorOf = (version) => String(version ?? "").split(".")[0];
  const lines = [];

  const rows = [];
  for (const [name, info] of Object.entries(outdated)) {
    for (const entry of Array.isArray(info) ? info : [info]) {
      if (!entry?.latest || entry.current === entry.latest) continue;
      rows.push({
        name,
        current: entry.current ?? "missing",
        wanted: entry.wanted ?? "",
        latest: entry.latest,
        kind: majorOf(entry.current) !== majorOf(entry.latest) ? "major" : "minor/patch",
      });
    }
  }
  rows.sort((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "major" ? -1 : 1,
  );

  lines.push("### Still outdated after this update", "");
  if (rows.length === 0) {
    lines.push("Every direct dependency is on its latest version.", "");
  } else {
    lines.push(
      "Major versions usually need code changes, so they are left to be done one by one.",
      "",
      "| Package | Current | Wanted (range) | Latest | Type |",
      "|---|---|---|---|---|",
      ...rows
        .slice(0, 60)
        .map((r) => `| \`${r.name}\` | ${r.current} | ${r.wanted} | ${r.latest} | ${r.kind} |`),
      "",
    );
    if (rows.length > 60) lines.push(`…and ${rows.length - 60} more (run \`npm outdated\`).`, "");
  }

  lines.push("### npm audit (production dependencies, after this update)", "");
  const counts = audit?.metadata?.vulnerabilities;
  if (counts) {
    lines.push(
      "| Critical | High | Moderate | Low |",
      "|---|---|---|---|",
      `| ${counts.critical ?? 0} | ${counts.high ?? 0} | ${counts.moderate ?? 0} | ${counts.low ?? 0} |`,
      "",
    );
    const serious = Object.entries(audit.vulnerabilities ?? {})
      .filter(([, v]) => v.severity === "critical" || v.severity === "high")
      .map(([name, v]) => `- \`${name}\` (${v.severity})${v.fixAvailable ? "" : ", no fix available yet"}`);
    if (serious.length) lines.push("Critical and high:", "", ...serious.slice(0, 30), "");
  } else {
    lines.push("npm audit did not return results.", "");
  }

  console.log(lines.join("\n"));
}

const [command, ...args] = process.argv.slice(2);
if (command === "updatable") {
  updatable();
} else if (command === "report") {
  report(args[0], args[1]);
} else {
  console.error("Usage: dependency-updates.mjs updatable | report <outdated.json> <audit.json>");
  process.exit(2);
}
