#!/usr/bin/env node

/**
 * Terminal script to view application logs from MongoDB
 * Usage:
 *   node scripts/view-logs.js                    # Show last 50 logs
 *   node scripts/view-logs.js --level error       # Show only errors
 *   node scripts/view-logs.js --limit 100        # Show last 100 logs
 *   node scripts/view-logs.js --level error --limit 20
 *   node scripts/view-logs.js --search "payment"  # Search in messages
 *   node scripts/view-logs.js --hours 24         # Last 24 hours
 *   node scripts/view-logs.js --level error --hours 1  # Errors in last hour
 */

const { MongoClient } = require("mongodb");
require("dotenv").config({ path: ".env" });

// Colors for terminal output
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
};

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    level: null,
    limit: 50,
    search: null,
    hours: null,
    minutes: null,
    tail: false,
    json: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--level" || arg === "-l") {
      options.level = args[++i]?.toLowerCase();
    } else if (arg === "--limit" || arg === "-n") {
      options.limit = parseInt(args[++i]) || 50;
    } else if (arg === "--search" || arg === "-s") {
      options.search = args[++i];
    } else if (arg === "--hours" || arg === "-h") {
      options.hours = parseInt(args[++i]) || 1;
    } else if (arg === "--minutes" || arg === "-m") {
      options.minutes = parseInt(args[++i]) || 1;
    } else if (arg === "--tail" || arg === "-t") {
      options.tail = true;
    } else if (arg === "--json" || arg === "-j") {
      options.json = true;
    } else if (arg === "--help") {
      --limit, -n <number>     Number of logs to show (default: 50)
  --search, -s <text>     Search in log messages
  --hours, -h <number>    Show logs from last N hours
  --minutes, -m <number>   Show logs from last N minutes
  --tail, -t              Follow logs (auto-refresh every 2 seconds)
  --json, -j              Output as JSON
  --help                  Show this help message

Note:
  - Errors are displayed with full stack traces and error context
  - All log levels are shown by default (use --level to filter)
  - Error logs are highlighted in red for easy identification

Examples:
  node scripts/view-logs.js                    # Show all logs (includes errors)
  node scripts/view-logs.js --level error     # Show only errors
  node scripts/view-logs.js --level error --limit 20
  node scripts/view-logs.js --search "payment" --hours 1
  node scripts/view-logs.js --tail            # Live tail mode (shows all logs including errors)
      `);
      process.exit(0);
    }
  }

  return options;
}

// Get color for log level
function getLevelColor(level) {
  switch (level) {
    case "error":
      return colors.red;
    case "warn":
      return colors.yellow;
    case "info":
      return colors.green;
    case "debug":
      return colors.cyan;
    case "log":
      return colors.blue;
    default:
      return colors.white;
  }
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return "N/A";
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

// Format log entry for display
function formatLog(log, options) {
  if (options.json) {
    return JSON.stringify(log, null, 2);
  }

  const levelColor = getLevelColor(log.level);
  const timestamp = formatTimestamp(log.timestamp || log.createdAt);
  const level = log.level.toUpperCase().padEnd(5);
  const message = log.message || "No message";

  // Make errors more prominent
  let output = `${colors.dim}${timestamp}${colors.reset} `;
  if (log.level === "error") {
    output += `${colors.red}${colors.bright}${level}${colors.reset} `;
    output += `${colors.red}${colors.bright}${message}${colors.reset}\n`;
  } else {
    output += `${levelColor}${level}${colors.reset} `;
    output += `${message}\n`;
  }

  // Show context if available
  if (log.context && Object.keys(log.context).length > 0) {
    const contextStr = JSON.stringify(log.context, null, 2)
      .split("\n")
      .map((line) => `  ${colors.dim}${line}${colors.reset}`)
      .join("\n");
    output += contextStr + "\n";
  }

  // Show error details if available (for error level logs)
  if (log.level === "error") {
    // Show error from context if available
    if (log.context?.error) {
      const error = log.context.error;
      output += `  ${colors.red}━━━ Error Details ━━━${colors.reset}\n`;
      if (error.name) {
        output += `  ${colors.red}Type: ${error.name}${colors.reset}\n`;
      }
      if (error.message) {
        output += `  ${colors.red}Message: ${error.message}${colors.reset}\n`;
      }

      // Show full stack trace for errors (not just first 3 lines)
      if (error.stack) {
        output += `  ${colors.red}Stack Trace:${colors.reset}\n`;
        const stackLines = error.stack.split("\n");
        stackLines.forEach((line, index) => {
          // Show first 10 lines, then indicate if there are more
          if (index < 10) {
            output += `    ${colors.dim}${line}${colors.reset}\n`;
          } else if (index === 10 && stackLines.length > 11) {
            output += `    ${colors.dim}... (${stackLines.length - 10} more lines)${colors.reset}\n`;
          }
        });
      }
    }

    // Also show stack trace at log level if available (and different from context error)
    if (
      log.stack &&
      (!log.context?.error || log.stack !== log.context.error.stack)
    ) {
      output += `  ${colors.red}Stack Trace:${colors.reset}\n`;
      const stackLines = log.stack.split("\n");
      stackLines.forEach((line, index) => {
        if (index < 10) {
          output += `    ${colors.dim}${line}${colors.reset}\n`;
        } else if (index === 10 && stackLines.length > 11) {
          output += `    ${colors.dim}... (${stackLines.length - 10} more lines)${colors.reset}\n`;
        }
      });
    }

    // Show error-related context fields
    if (log.context) {
      const errorContextKeys = Object.keys(log.context).filter(
        (key) =>
          key !== "error" && key !== "timestamp" && key !== "timestampUnix"
      );
      if (errorContextKeys.length > 0) {
        output += `  ${colors.yellow}Error Context:${colors.reset}\n`;
        errorContextKeys.forEach((key) => {
          const value = log.context[key];
          if (value !== null && value !== undefined) {
            const valueStr =
              typeof value === "object"
                ? JSON.stringify(value, null, 2)
                : String(value);
            // Truncate very long values
            const displayValue =
              valueStr.length > 200
                ? valueStr.substring(0, 200) + "..."
                : valueStr;
            output += `    ${colors.dim}${key}: ${displayValue}${colors.reset}\n`;
          }
        });
      }
    }
  }

  // Show request context if available
  if (log.ip || log.url || log.userAgent) {
    output += `  ${colors.cyan}Request:${colors.reset}\n`;
    if (log.ip) output += `    ${colors.dim}IP: ${log.ip}${colors.reset}\n`;
    if (log.url) output += `    ${colors.dim}URL: ${log.url}${colors.reset}\n`;
    if (log.userAgent) {
      const ua =
        log.userAgent.length > 80
          ? log.userAgent.substring(0, 80) + "..."
          : log.userAgent;
      output += `    ${colors.dim}UA: ${ua}${colors.reset}\n`;
    }
  }

  return output;
}

// Connect to MongoDB and fetch logs
async function fetchLogs(options, client = null) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(
      `${colors.red}Error: MONGODB_URI not found in .env${colors.reset}`
    );
    process.exit(1);
  }

  let shouldClose = false;
  if (!client) {
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000, // 5 second timeout
      connectTimeoutMS: 5000,
    });
    shouldClose = true;
  }

  try {
    // Connect if not already connected (for new clients or disconnected persistent clients)
    if (shouldClose || !client.topology || !client.topology.isConnected()) {
      await Promise.race([
        client.connect(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Connection timeout")), 5000)
        ),
      ]);
    }

    const db = client.db("pinescriptAI");
    const collection = db.collection("applicationLogs");

    // Build query
    const query = {};

    // Filter by level
    if (options.level) {
      query.level = options.level;
    }

    // Filter by time
    if (options.hours || options.minutes) {
      const now = new Date();
      const hours = options.hours || 0;
      const minutes = options.minutes || 0;
      const timeAgo = new Date(
        now.getTime() - (hours * 60 + minutes) * 60 * 1000
      );
      query.$or = [
        { timestamp: { $gte: timeAgo } },
        { createdAt: { $gte: timeAgo } },
      ];
    }

    // Search in message
    if (options.search) {
      query.message = { $regex: options.search, $options: "i" };
    }

    // Fetch logs with timeout
    const logs = await Promise.race([
      collection
        .find(query)
        .sort({ timestamp: -1, createdAt: -1 })
        .limit(options.limit)
        .toArray(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Query timeout")), 10000)
      ),
    ]);

    return logs;
  } catch (error) {
    console.error(
      `${colors.red}Error fetching logs:${colors.reset}`,
      error.message
    );
    throw error;
  } finally {
    if (shouldClose) {
      try {
        await client.close();
      } catch (closeError) {
        // Ignore close errors
      }
    }
  }
}

// Main function
async function main() {
  const options = parseArgs();

  if (options.tail) {
    // Tail mode - continuously append new logs
    ===${colors.reset}`
    );
    let lastTimestamp = null;
    let lastLogIds = new Set(); // Track seen log IDs to avoid duplicates
    let isRunning = true;
    let connectionErrors = 0;
    let totalLogsShown = 0;
    const maxLogsInMemory = 1000; // Limit to prevent memory issues

    // Create persistent connection for tail mode
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error(
        `${colors.red}Error: MONGODB_URI not found in .env${colors.reset}`
      );
      process.exit(1);
    }

    const persistentClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });

    try {
      await persistentClient.connect();
      } catch (error) {
      console.error(
        `${colors.red}Failed to connect to MongoDB:${colors.reset}`,
        error.message
      );
      process.exit(1);
    }

    // Show initial batch of logs
    try {
      const initialLogs = await fetchLogs(
        { ...options, limit: 50 },
        persistentClient
      );

      if (initialLogs.length > 0) {
        ===${colors.reset}\n`
        );

        initialLogs.reverse().forEach((log) => {
          const logId =
            log._id?.toString() ||
            `${log.timestamp || log.createdAt}_${log.message}`;
          lastLogIds.add(logId);
          process.stdout.write(formatLog(log, options));
          if (!options.json) {
            process.stdout.write("\n");
          }
          totalLogsShown++;
        });

        // Set last timestamp from the most recent log
        const latestLog = initialLogs[initialLogs.length - 1];
        lastTimestamp = new Date(latestLog.timestamp || latestLog.createdAt);

        .toLocaleTimeString()}) ---${colors.reset}\n`
        );
      } else {
        }
    } catch (error) {
      console.error(
        `${colors.red}Failed to fetch initial logs:${colors.reset}`,
        error.message
      );
      }

    const fetchAndAppendNewLogs = async () => {
      if (!isRunning) return;

      try {
        // Fetch recent logs (last 100 to catch any we might have missed)
        const allRecentLogs = await fetchLogs(
          { ...options, limit: 100 },
          persistentClient
        );
        connectionErrors = 0; // Reset error count on success

        // Filter to show only new logs we haven't seen
        const newLogs = allRecentLogs.filter((log) => {
          const logId =
            log._id?.toString() ||
            `${log.timestamp || log.createdAt}_${log.message}`;

          // Skip if we've already seen this log
          if (lastLogIds.has(logId)) {
            return false;
          }

          // If we have a lastTimestamp, only show logs after it
          if (lastTimestamp) {
            const logTime = new Date(log.timestamp || log.createdAt);
            return logTime > lastTimestamp;
          }

          return true;
        });

        // Sort new logs by timestamp (oldest first) to append in order
        newLogs.sort((a, b) => {
          const timeA = new Date(a.timestamp || a.createdAt).getTime();
          const timeB = new Date(b.timestamp || b.createdAt).getTime();
          return timeA - timeB;
        });

        if (newLogs.length > 0) {
          // Append new logs to output
          newLogs.forEach((log) => {
            const logId =
              log._id?.toString() ||
              `${log.timestamp || log.createdAt}_${log.message}`;
            lastLogIds.add(logId);
            process.stdout.write(formatLog(log, options));
            if (!options.json) {
              process.stdout.write("\n");
            }
            totalLogsShown++;

            // Update last timestamp
            const logTime = new Date(log.timestamp || log.createdAt);
            if (!lastTimestamp || logTime > lastTimestamp) {
              lastTimestamp = logTime;
            }
          });

          // Clean up old log IDs if we have too many in memory
          if (lastLogIds.size > maxLogsInMemory) {
            const idsArray = Array.from(lastLogIds);
            const toKeep = idsArray.slice(-maxLogsInMemory);
            lastLogIds = new Set(toKeep);
          }

          // Show status
          process.stdout.write(
            `${colors.dim}[${new Date().toLocaleTimeString()}] ${newLogs.length} new log(s) | Total shown: ${totalLogsShown}${colors.reset}\n`
          );
        } else {
          // Show status indicator (overwrite the last line)
          process.stdout.write(
            `\r${colors.dim}[${new Date().toLocaleTimeString()}] Waiting for new logs... (Total shown: ${totalLogsShown})${colors.reset}`
          );
        }
      } catch (error) {
        connectionErrors++;
        process.stdout.write(
          `\r${colors.red}[${new Date().toLocaleTimeString()}] Error: ${error.message} (Attempt ${connectionErrors})${colors.reset}\n`
        );

        // If too many errors, stop
        if (connectionErrors >= 5) {
          console.error(
            `\n${colors.red}Too many connection errors. Stopping tail mode.${colors.reset}`
          );
          isRunning = false;
          process.exit(1);
        }
      }
    };

    // Refresh every 2 seconds
    const interval = setInterval(() => {
      if (isRunning) {
        fetchAndAppendNewLogs();
      }
    }, 2000);

    // Handle Ctrl+C
    process.on("SIGINT", async () => {
      isRunning = false;
      clearInterval(interval);
      try {
        await persistentClient.close();
      } catch (closeError) {
        // Ignore close errors
      }
      process.exit(0);
    });
  } else {
    // One-time fetch
    try {
      const logs = await fetchLogs(options);

      if (logs.length === 0) {
        return;
      }

      ===${colors.reset}\n`
      );

      logs.forEach((log) => {
        process.stdout.write(formatLog(log, options));
        if (!options.json) {
          process.stdout.write("\n");
        }
      });

      } catch (error) {
      console.error(
        `${colors.red}Failed to fetch logs:${colors.reset}`,
        error.message
      );
      process.exit(1);
    }
  }
}

// Run the script
main().catch((error) => {
  console.error(`${colors.red}Unexpected error:${colors.reset}`, error);
  process.exit(1);
});
