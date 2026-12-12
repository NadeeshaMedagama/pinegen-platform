#!/usr/bin/env node

const { spawn } = require("child_process");
const path = require("path");

// Colors for terminal output
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
};

// Spinner frames
const spinnerFrames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
let spinnerIndex = 0;
let spinnerInterval = null;

function getSpinner() {
  return spinnerFrames[spinnerIndex % spinnerFrames.length];
}

// Check if running in CI environment
const isCI = process.env.CI === 'true' || process.env.CI === '1' || process.env.GITHUB_ACTIONS === 'true';

function startSpinner(message) {
  if (isCI) {
    // In CI, just log the message once without spinner
    console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
    return;
  }
  spinnerIndex = 0;
  spinnerInterval = setInterval(() => {
    process.stdout.write(
      `\r${colors.cyan}${getSpinner()}${colors.reset} ${message}`
    );
    spinnerIndex++;
  }, 100);
}

function stopSpinner() {
  if (spinnerInterval) {
    clearInterval(spinnerInterval);
    spinnerInterval = null;
    process.stdout.write("\r" + " ".repeat(80) + "\r"); // Clear line
  }
}

function log(message, color = colors.reset) {
  stopSpinner();
  console.log(`${color}${message}${colors.reset}`);
}

function logStep(step, message) {
  const timestamp = new Date().toLocaleTimeString();
  log(
    `[${timestamp}] ${colors.blue}▶${colors.reset} ${colors.bright}${step}${colors.reset} ${message}`,
    colors.reset
  );
}

function logSuccess(message) {
  log(`✓ ${message}`, colors.green);
}

function logError(message) {
  log(`✗ ${message}`, colors.red);
}

function logInfo(message) {
  log(`ℹ ${message}`, colors.cyan);
}

// Main build process
console.log(
  `\n${colors.bright}${colors.blue}═══════════════════════════════════════════════════════════${colors.reset}`
);
console.log(
  `${colors.bright}${colors.blue}  Building Next.js Application${colors.reset}`
);
console.log(
  `${colors.bright}${colors.blue}═══════════════════════════════════════════════════════════${colors.reset}\n`
);

// Get NODE_OPTIONS from environment or use default
const nodeOptions = process.env.NODE_OPTIONS || "--max-old-space-size=4096";

logStep("INIT", "Starting build process...");
logInfo(`Node options: ${nodeOptions}`);
logInfo("Build command: next build");
logInfo("ℹ Note: MongoDB and Stripe keys are NOT required at build time");
logInfo("ℹ These are runtime-only and will be checked when the server starts\n");

// Set environment variables
process.env.NODE_OPTIONS = nodeOptions;
process.env.NEXT_IGNORE_INCORRECT_LOCKFILE = "true";
process.env.PINEGEN_STATIC_BUILD = "1";

// Track build stages
let currentStage = "Initializing";
const stages = [
  "Initializing",
  "Compiling pages",
  "Collecting page data",
  "Generating static pages",
  "Finalizing build",
];

let stageIndex = 0;
let lastOutputTime = Date.now();

// Spawn the build process
const buildProcess = spawn("next", ["build"], {
  cwd: path.join(__dirname, ".."),
  shell: true,
  stdio: ["inherit", "pipe", "pipe"],
  env: {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
    NEXT_IGNORE_INCORRECT_LOCKFILE: "true",
    PINEGEN_STATIC_BUILD: "1",
  },
});

// Handle stdout
buildProcess.stdout.on("data", (data) => {
  stopSpinner();
  const output = data.toString();
  const lines = output.split("\n").filter((line) => line.trim());

  lines.forEach((line) => {
    // Detect build stages from Next.js output
    if (line.includes("Creating an optimized production build")) {
      currentStage = "Compiling pages";
      logStep("BUILD", "Creating optimized production build...");
    } else if (line.includes("Compiling /")) {
      currentStage = "Compiling pages";
      const match = line.match(/Compiling\s+(.+?)\s+\.\.\./);
      if (match) {
        startSpinner(`Compiling ${match[1]}`);
      }
    } else if (line.includes("Collecting page data")) {
      currentStage = "Collecting page data";
      logStep("DATA", "Collecting page data...");
    } else if (line.includes("Generating static pages")) {
      currentStage = "Generating static pages";
      logStep("STATIC", "Generating static pages...");
    } else if (line.includes("Finalizing page optimization")) {
      currentStage = "Finalizing build";
      logStep("FINAL", "Finalizing page optimization...");
    } else if (line.includes("Route (app)")) {
      // Show route compilation
      const match = line.match(/Route\s+\(app\)\s+(.+?)\s+/);
      if (match) {
        startSpinner(`Building route: ${match[1]}`);
      }
    } else if (
      line.includes("○") ||
      line.includes("●") ||
      line.includes("λ") ||
      line.includes("ƒ")
    ) {
      // Next.js route indicators
      startSpinner(`Processing routes...`);
    } else if (line.includes("✓") || line.includes("success")) {
      logSuccess(line);
    } else if (
      line.includes("error") ||
      line.includes("Error") ||
      line.includes("Failed")
    ) {
      logError(line);
    } else if (line.trim() && !line.includes("Warning")) {
      // Show other output
      console.log(`  ${line}`);
    }

    lastOutputTime = Date.now();
  });
});

// Handle stderr
buildProcess.stderr.on("data", (data) => {
  stopSpinner();
  const output = data.toString();
  if (output.includes("Warning")) {
    log(`⚠ ${output.trim()}`, colors.yellow);
  } else {
    logError(output.trim());
  }
  lastOutputTime = Date.now();
});

// Show progress indicator when no output for a while
const progressInterval = setInterval(() => {
  if (isCI) {
    // Don't show spinner in CI
    return;
  }
  if (Date.now() - lastOutputTime > 2000 && !spinnerInterval) {
    startSpinner(`${currentStage}...`);
  }
}, 1000);

// Handle process exit
buildProcess.on("close", (code) => {
  stopSpinner();
  clearInterval(progressInterval);

  console.log("");
  if (code === 0) {
    logSuccess("Build completed successfully!");
    console.log(
      `\n${colors.bright}${colors.green}═══════════════════════════════════════════════════════════${colors.reset}`
    );
    console.log(
      `${colors.bright}${colors.green}  ✓ Build finished successfully${colors.reset}`
    );
    console.log(
      `${colors.bright}${colors.green}═══════════════════════════════════════════════════════════${colors.reset}\n`
    );
    process.exit(0);
  } else {
    logError(`Build failed with exit code ${code}`);
    console.log(
      `\n${colors.bright}${colors.red}═══════════════════════════════════════════════════════════${colors.reset}`
    );
    console.log(`${colors.bright}${colors.red}  ✗ Build failed${colors.reset}`);
    console.log(
      `${colors.bright}${colors.red}═══════════════════════════════════════════════════════════${colors.reset}\n`
    );
    process.exit(code);
  }
});

// Handle errors
buildProcess.on("error", (error) => {
  stopSpinner();
  clearInterval(progressInterval);
  logError(`Failed to start build process: ${error.message}`);
  process.exit(1);
});

// Handle process termination
process.on("SIGINT", () => {
  stopSpinner();
  clearInterval(progressInterval);
  logInfo("Build interrupted by user");
  buildProcess.kill("SIGINT");
  process.exit(130);
});

process.on("SIGTERM", () => {
  stopSpinner();
  clearInterval(progressInterval);
  logInfo("Build terminated");
  buildProcess.kill("SIGTERM");
  process.exit(143);
});
