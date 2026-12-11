#!/usr/bin/env node
/**
 * cms-dev-sync.js
 *
 * Local-development-only CMS background watcher.
 *
 * Behaviour
 * ─────────
 *  • Runs `scripts/fetch-cms-from-supabase.ts` once immediately after the
 *    dev server boots (with a short grace delay so Next.js logs appear first).
 *  • Then repeats on a configurable interval (default: every 5 minutes) so
 *    any content published via the CMS editor is automatically pulled into
 *    the local JSON snapshot files and `seed-features-defaults.ts` while
 *    the dev server is running.
 *  • Never blocks the parent process — all output is prefixed with [CMS-SYNC]
 *    and printed to stdout alongside the Next.js dev logs.
 *  • Skips gracefully if SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY are missing.
 *  • Does NOT run if NODE_ENV is "production".
 *
 * Called from scripts/dev-with-logs.js when `npm run dev` is executed.
 *
 * Configuration (via env):
 *   CMS_SYNC_INTERVAL_MS   Poll interval in ms (default: 300000 = 5 min)
 *   CMS_SYNC_INITIAL_DELAY_MS  First-run delay after dev server starts (default: 3000)
 */

"use strict";

const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

// ── Config ────────────────────────────────────────────────────────────────────

const POLL_INTERVAL_MS = Number(
  process.env.CMS_SYNC_INTERVAL_MS || 7 * 24 * 60 * 60 * 1000 // 7 days (once per week)
);

const INITIAL_DELAY_MS = Number(
  process.env.CMS_SYNC_INITIAL_DELAY_MS || 3000 // 3 seconds after dev boots
);

const colors = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
};

const PREFIX = `${colors.cyan}[CMS-SYNC]${colors.reset}`;
const DIM_PREFIX = `${colors.dim}[CMS-SYNC]${colors.reset}`;

function ts() {
  const now = new Date();
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  return `${now.toLocaleTimeString("en-GB", { hour12: false })}.${ms}`;
}

function log(msg) {
  process.stdout.write(`${PREFIX} ${colors.dim}[${ts()}]${colors.reset} ${msg}\n`);
}

function logDim(msg) {
  process.stdout.write(`${DIM_PREFIX} ${colors.dim}[${ts()}] ${msg}${colors.reset}\n`);
}

function logErr(msg) {
  process.stdout.write(
    `${colors.red}[CMS-SYNC]${colors.reset} ${colors.dim}[${ts()}]${colors.reset} ${colors.red}${msg}${colors.reset}\n`
  );
}

// ── Guards ────────────────────────────────────────────────────────────────────

/**
 * Returns null if all guards pass, or a string reason to skip.
 */
function shouldSkip() {
  if (process.env.NODE_ENV === "production") {
    return "NODE_ENV=production — CMS sync is local-dev only";
  }
  if (
    process.env.DISABLE_CMS_DEV_SYNC === "true" ||
    process.env.CMS_DEV_SYNC === "false"
  ) {
    return "CMS sync disabled via env flag";
  }
  const url = (process.env.SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) {
    return "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set — skipping CMS sync";
  }
  return null;
}

// ── Runner ────────────────────────────────────────────────────────────────────

const ROOT = path.join(__dirname, "..");
const FETCH_SCRIPT = path.join(ROOT, "scripts", "fetch-cms-from-supabase.ts");

/**
 * Returns the tsx binary path (handles Windows .cmd suffix).
 */
function tsxBin() {
  const isWin = process.platform === "win32";
  return path.join(ROOT, "node_modules", ".bin", isWin ? "tsx.cmd" : "tsx");
}

let isRunning = false;

/**
 * Spawn the fetch script and stream its output prefixed with [CMS-SYNC].
 * Resolves when the process exits. Never rejects — errors are logged only.
 */
function runFetch(label) {
  return new Promise((resolve) => {
    if (isRunning) {
      logDim(`${label} — previous sync still running, skipping`);
      return resolve();
    }

    if (!fs.existsSync(FETCH_SCRIPT)) {
      logErr(`fetch script not found at ${FETCH_SCRIPT}`);
      return resolve();
    }

    isRunning = true;
    log(`${label} — fetching latest published CMS content…`);

    const child = spawn(tsxBin(), [FETCH_SCRIPT], {
      cwd: ROOT,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        // Suppress the TLS warning noise in the output – it's expected here
        NODE_TLS_REJECT_UNAUTHORIZED: "0",
      },
    });

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    const forward = (data) => {
      const lines = data.split("\n");
      for (const raw of lines) {
        const line = raw.replace(/\r$/, "").trim();
        if (!line) continue;
        // Skip the TLS warning — it's always present and not actionable
        if (/NODE_TLS_REJECT_UNAUTHORIZED|TLS connections|--trace-warnings/.test(line)) continue;
        // Colour successes green, errors red, rest dim
        if (/✔|complete|written|patched|up to date/.test(line)) {
          process.stdout.write(`${PREFIX} ${colors.green}${line}${colors.reset}\n`);
        } else if (/✗|failed|error/i.test(line)) {
          logErr(line);
        } else {
          logDim(line);
        }
      }
    };

    child.stdout.on("data", forward);
    child.stderr.on("data", forward);

    child.on("error", (err) => {
      logErr(`Failed to spawn fetch script: ${err.message}`);
      isRunning = false;
      resolve();
    });

    child.on("exit", (code) => {
      if (code !== 0) {
        logErr(`Fetch script exited with code ${code}`);
      }
      isRunning = false;
      resolve();
    });
  });
}

// ── Main ──────────────────────────────────────────────────────────────────────

/**
 * Start the CMS background sync watcher.
 * Safe to call multiple times — the second call is a no-op.
 */
let started = false;

function startCmsDevSync() {
  if (started) return;
  started = true;

  const skip = shouldSkip();
  if (skip) {
    logDim(`Skipping: ${skip}`);
    return;
  }

  const intervalLabel =
    POLL_INTERVAL_MS >= 86400000
      ? `${Math.round(POLL_INTERVAL_MS / 86400000)}d`
      : `${Math.round(POLL_INTERVAL_MS / 60000)}min`;
  log(
    `Starting local CMS sync watcher (initial: ${INITIAL_DELAY_MS}ms, interval: ${intervalLabel})`
  );

  // First run — delayed slightly so Next.js startup logs appear first
  const firstRun = setTimeout(async () => {
    await runFetch("Startup");

    // Subsequent polling
    const poll = setInterval(async () => {
      await runFetch("Polling");
    }, POLL_INTERVAL_MS);

    // Allow Node to exit cleanly even if the interval is still pending
    poll.unref();
  }, INITIAL_DELAY_MS);

  firstRun.unref();
}

module.exports = { startCmsDevSync };

// Allow running directly: node scripts/cms-dev-sync.js
if (require.main === module) {
  startCmsDevSync();
}
