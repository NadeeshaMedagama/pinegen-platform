#!/usr/bin/env node

const { spawn } = require("child_process");
const path = require("path");
const { startCmsDevSync } = require("./cms-dev-sync");

const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
};

/** Default to webpack - Turbopack filesystem cache causes heavy disk I/O on Windows. */
function resolveDevBundler() {
  const useTurbo =
    String(process.env.NEXT_USE_TURBO || "")
      .trim()
      .toLowerCase() === "true";
  return { useTurbo, useWebpack: !useTurbo };
}

function timestamp() {
  const now = new Date();
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  return `${now.toLocaleTimeString("en-GB", { hour12: false })}.${ms}`;
}

function logBanner() {
  const cwd = process.cwd();
  const nodeOpts = process.env.NODE_OPTIONS || "(not set)";
  const { useTurbo, useWebpack } = resolveDevBundler();
  const devCommand = useTurbo ? "next dev --turbo" : "next dev --webpack";
  console.log(
    `\n${colors.bright}${colors.blue}════════════════════════════════════════════════════════════════${colors.reset}`,
  );
  console.log(
    `${colors.bright}${colors.blue}  Next.js dev server${colors.reset}`,
  );
  console.log(
    `${colors.bright}${colors.blue}════════════════════════════════════════════════════════════════${colors.reset}\n`,
  );
  console.log(
    `${colors.cyan}[${timestamp()}] [INIT]${colors.reset} CWD: ${cwd}`,
  );
  console.log(
    `${colors.cyan}[${timestamp()}] [INIT]${colors.reset} NODE_OPTIONS: ${nodeOpts}`,
  );
  console.log(
    `${colors.cyan}[${timestamp()}] [INIT]${colors.reset} NEXT_IGNORE_INCORRECT_LOCKFILE: ${process.env.NEXT_IGNORE_INCORRECT_LOCKFILE || "true"}`,
  );
  console.log(
    `${colors.cyan}[${timestamp()}] [INIT]${colors.reset} Command: ${devCommand}`,
  );
  console.log(
    `${colors.cyan}[${timestamp()}] [INIT]${colors.reset} NODE_ENV: ${process.env.NODE_ENV || "(development)"}`,
  );
  console.log(
    `${colors.dim}[${timestamp()}] [INIT] Spawning Next.js dev process...${colors.reset}\n`,
  );
}

function isNoisyBrowserForwardedLog(line) {
  return (
    /openpanel(api)?\.pinegen\.ai|openpanel\.dev|op1\.js/i.test(line) ||
    /CORS policy/i.test(line) ||
    /Access-Control-Allow-Origin/i.test(line) ||
    /Error fetching user package/i.test(line) ||
    /checkAuthAndLoadThreads/i.test(line) ||
    (/Max retries reached/i.test(line) && /Failed to fetch/i.test(line)) ||
    (/net::ERR_FAILED/i.test(line) && /openpanel|op1\.js/i.test(line))
  );
}

function highlight(line) {
  const t = timestamp();
  if (
    /ready|started|compiled|compiling|listening|localhost|127\.0\.0\.1/i.test(
      line,
    )
  ) {
    return `${colors.green}[${t}] [NEXT]${colors.reset} ${line}`;
  }
  if (/error|failed|exception|EADDRINUSE|ECONNREFUSED/i.test(line)) {
    return `${colors.red}[${t}] [NEXT]${colors.reset} ${colors.red}${line}${colors.reset}`;
  }
  if (/warn|deprecat/i.test(line)) {
    return `${colors.yellow}[${t}] [NEXT]${colors.reset} ${colors.yellow}${line}${colors.reset}`;
  }
  if (/fetch|GET|POST|PUT|DELETE|api\//i.test(line)) {
    return `${colors.magenta}[${t}] [REQ]${colors.reset} ${line}`;
  }
  if (/filesystem cache|cache database compaction/i.test(line)) {
    return null;
  }
  return `${colors.dim}[${t}] [NEXT]${colors.reset} ${line}`;
}

function main() {
  logBanner();

  const projectRoot = path.join(__dirname, "..");
  const nodeOptions = process.env.NODE_OPTIONS || "--max-old-space-size=4096";
  const { useTurbo, useWebpack } = resolveDevBundler();

  const env = {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
    NEXT_IGNORE_INCORRECT_LOCKFILE: "true",
    NEXT_TELEMETRY_DISABLED: process.env.NEXT_TELEMETRY_DISABLED || "1",
  };

  const nextArgs = useTurbo ? ["dev", "--turbo"] : ["dev", "--webpack"];

  const child = spawn("next", nextArgs, {
    cwd: projectRoot,
    shell: true,
    stdio: ["inherit", "pipe", "pipe"],
    env,
  });

  // Start the CMS background sync watcher in parallel (local dev only).
  // This fetches the latest published Supabase CMS content once on startup
  // and then polls every 5 minutes, keeping data/*.json and
  // seed-features-defaults.ts in sync without affecting production.
  startCmsDevSync();

  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");

  child.stdout.on("data", (data) => {
    const lines = data.split("\n");
    for (const line of lines) {
      const trimmed = line.replace(/\r$/, "").trim();
      if (trimmed && !isNoisyBrowserForwardedLog(trimmed)) {
        const out = highlight(trimmed);
        if (out) console.log(out);
      }
    }
  });

  child.stderr.on("data", (data) => {
    const lines = data.split("\n");
    for (const line of lines) {
      const trimmed = line.replace(/\r$/, "").trim();
      if (trimmed && !isNoisyBrowserForwardedLog(trimmed)) {
        const out = highlight(trimmed);
        if (out) console.log(out);
      }
    }
  });

  child.on("error", (err) => {
    console.error(
      `${colors.red}[${timestamp()}] [FATAL]${colors.reset} Failed to start Next.js:`,
      err.message,
    );
    process.exit(1);
  });

  child.on("exit", (code, signal) => {
    const t = timestamp();
    if (code !== 0 && code !== null) {
      console.log(
        `\n${colors.red}[${t}] [EXIT]${colors.reset} Process exited with code ${code}`,
      );
      process.exit(code);
    }
    if (signal) {
      console.log(
        `\n${colors.yellow}[${t}] [EXIT]${colors.reset} Process stopped by signal: ${signal}`,
      );
    }
  });
}

main();
