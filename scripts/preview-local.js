#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const standaloneDir = path.join(root, ".next", "standalone");
const serverJs = path.join(standaloneDir, "server.js");

function log(message) {
  console.log(message);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  ensureDir(path.dirname(dest));
  fs.cpSync(src, dest, { recursive: true, force: true });
}

function walkFiles(dir, visit) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(abs, visit);
    } else if (entry.isFile()) {
      visit(abs);
    }
  }
}

function patchStandaloneBaseHref(baseHref) {
  const baseTagPattern = /<base href="https?:\/\/[^"]+\/"\s*\/?>/g;
  let patched = 0;

  walkFiles(standaloneDir, (file) => {
    if (!file.endsWith(".html")) return;
    const content = fs.readFileSync(file, "utf8");
    const next = content.replace(baseTagPattern, `<base href="${baseHref}"/>`);
    if (next !== content) {
      fs.writeFileSync(file, next, "utf8");
      patched++;
    }
  });

  if (patched > 0) {
    log(`  Patched ${patched} prerendered page(s) to use base href ${baseHref}`);
  }
}

if (!fs.existsSync(serverJs)) {
  console.error(
    "Missing .next/standalone/server.js - run `npm run build` before `npm run preview`.",
  );
  process.exit(1);
}

try {
  require("dotenv").config({ path: path.join(root, ".env.local") });
} catch {
  // dotenv is optional if env vars are already set
}

// Standalone output does not bundle static assets; mirror Next.js deploy layout.
copyRecursive(
  path.join(root, ".next", "static"),
  path.join(standaloneDir, ".next", "static"),
);
copyRecursive(path.join(root, "public"), path.join(standaloneDir, "public"));

const port = process.env.PORT || "3000";
const hostname = process.env.HOSTNAME || "localhost";
const localOrigin = `http://${hostname}:${port}`;
const localBaseHref = `${localOrigin}/`;

patchStandaloneBaseHref(localBaseHref);

log("");
log("Starting local production preview (standalone)");
log(`  Server:  ${serverJs}`);
log(`  URL:     ${localOrigin}`);
log(
  "  Note: NODE_TLS_REJECT_UNAUTHORIZED=0 (same as npm run dev) for local SSL inspection",
);
log("");

const child = spawn(process.execPath, [serverJs], {
  cwd: standaloneDir,
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: port,
    // Bind to localhost so redirects/middleware never resolve to 0.0.0.0:3000.
    HOSTNAME: hostname,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || localOrigin,
    FRONTEND_URL: process.env.FRONTEND_URL || localOrigin,
    PINEGEN_BASE_HREF: localBaseHref,
  },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
