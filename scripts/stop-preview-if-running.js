#!/usr/bin/env node

/**
 * Windows: standalone preview locks `.next/standalone` and makes `next build` fail
 * with EBUSY. Stop our preview server before build when it is still running.
 */

const { execSync } = require("child_process");
const os = require("os");

function sleepMs(ms) {
  if (os.platform() === "win32") {
    execSync(`powershell -NoProfile -Command "Start-Sleep -Milliseconds ${ms}"`, {
      stdio: "ignore",
    });
    return;
  }
  execSync(`node -e "setTimeout(()=>{},${ms})"`, { stdio: "ignore" });
}

function stopStandalonePreviewOnWindows() {
  const ps = [
    "Get-CimInstance Win32_Process -Filter \"Name = 'node.exe'\"",
    "| Where-Object { $_.CommandLine -like '*standalone*server.js*' }",
    "| ForEach-Object { $_.ProcessId }",
  ].join(" ");

  let out = "";
  try {
    out = execSync(`powershell -NoProfile -Command "${ps}"`, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch {
    return;
  }

  const pids = [...new Set(out.split(/\s+/).filter((id) => /^\d+$/.test(id)))];
  if (!pids.length) return;

  console.log(
    `[prebuild] Stopping preview server (PID ${pids.join(", ")}) so .next/standalone can be rebuilt...`,
  );

  for (const pid of pids) {
    try {
      execSync(`taskkill /PID ${pid} /F`, { stdio: "ignore" });
    } catch {
      // Process may already have exited.
    }
  }

  sleepMs(1500);
}

if (os.platform() === "win32") {
  stopStandalonePreviewOnWindows();
}
