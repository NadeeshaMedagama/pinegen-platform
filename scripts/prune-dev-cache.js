#!/usr/bin/env node
/**
 * Prune oversized Next.js dev caches that cause disk I/O spikes on Windows.
 * Runs automatically before `npm run dev` via the "predev" script.
 */
const fs = require("fs");
const path = require("path");

const THRESHOLD_MB = Number(process.env.DEV_CACHE_MAX_MB || 1024);
const LOG_RETENTION_DAYS = Number(process.env.DEV_LOG_RETENTION_DAYS || 7);

// Turbopack cache is removed every dev start - it grows fast and compacts aggressively on Windows.
const TURBOPACK_CACHE_DIRS = [
  ".next/dev/cache/turbopack",
  ".next/cache/turbopack",
  ".next/cache/turbopack-dev",
];

const CACHE_TARGETS = [".next/cache"];

function dirSizeBytes(dir) {
  let total = 0;
  let stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        try {
          total += fs.statSync(full).size;
        } catch {
          // ignore
        }
      }
    }
  }
  return total;
}

function removeDir(relPath) {
  const full = path.join(process.cwd(), relPath);
  if (!fs.existsSync(full)) return false;
  fs.rmSync(full, { recursive: true, force: true });
  return true;
}

function pruneTurbopackCaches() {
  for (const rel of TURBOPACK_CACHE_DIRS) {
    const full = path.join(process.cwd(), rel);
    if (!fs.existsSync(full)) continue;
    const bytes = dirSizeBytes(full);
    const mb = bytes / (1024 * 1024);
    if (removeDir(rel)) {
      process.stdout.write(
        `[prune-dev-cache] Removed ${rel} (${mb.toFixed(0)} MB)\n`,
      );
    }
  }
}

function pruneCaches() {
  for (const rel of CACHE_TARGETS) {
    const full = path.join(process.cwd(), rel);
    if (!fs.existsSync(full)) continue;

    const bytes = dirSizeBytes(full);
    const mb = bytes / (1024 * 1024);
    if (mb >= THRESHOLD_MB) {
      removeDir(rel);
      process.stdout.write(
        `[prune-dev-cache] Removed ${rel} (${mb.toFixed(0)} MB >= ${THRESHOLD_MB} MB limit)\n`,
      );
    }
  }
}

function pruneOldLogs() {
  const logsDir = path.join(process.cwd(), "logs");
  if (!fs.existsSync(logsDir)) return;

  const cutoff = Date.now() - LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  let removed = 0;

  for (const name of fs.readdirSync(logsDir)) {
    if (!name.endsWith(".log") && !name.includes(".log.")) continue;
    const full = path.join(logsDir, name);
    try {
      const stat = fs.statSync(full);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full);
        removed++;
      }
    } catch {
      // ignore
    }
  }

  if (removed > 0) {
    process.stdout.write(
      `[prune-dev-cache] Removed ${removed} log file(s) older than ${LOG_RETENTION_DAYS} days\n`,
    );
  }
}

function runPrune() {
  pruneTurbopackCaches();
  pruneCaches();
  pruneOldLogs();
}

module.exports = { runPrune };

if (require.main === module) {
  runPrune();
}
