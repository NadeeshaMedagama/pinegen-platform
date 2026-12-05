/**
 * Server Initialization
 * Call this when server starts to initialize health monitoring
 */

import {
  logServerStartup,
  performPeriodicHealthCheck,
} from "./serverHealthMonitor";
import { serverLogger } from "./serverLogger";

let healthCheckInterval: NodeJS.Timeout | null = null;

/**
 * Initialize server health monitoring
 */
export async function initializeServerHealthMonitoring(): Promise<void> {
  try {
    // Log server startup
    await logServerStartup();

    // Perform initial health check
    await performPeriodicHealthCheck();

    // Set up periodic health checks (every 5 minutes)
    healthCheckInterval = setInterval(
      async () => {
        // Add timeout to prevent health check from hanging (30 seconds max)
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Health check timeout")), 30000)
        );
        try {
          await Promise.race([performPeriodicHealthCheck(), timeoutPromise]);
        } catch (error: any) {
          await serverLogger.error(
            "Health check failed or timed out",
            error instanceof Error
              ? error
              : new Error(error.message || "Unknown error"),
            { module: "serverInit", timeout: 30000 }
          );
        }
      },
      5 * 60 * 1000
    ); // 5 minutes

    await serverLogger.info("Health monitoring initialized", {
      module: "serverInit",
      fileName: "serverInit.ts",
    });
  } catch (error: any) {
    await serverLogger.error(
      "Failed to initialize health monitoring",
      error instanceof Error ? error : new Error(String(error)),
      { module: "serverInit", fileName: "serverInit.ts" }
    );
  }
}

/**
 * Cleanup on server shutdown
 */
export function cleanupServerHealthMonitoring(): void {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
  }
}

// Handle graceful shutdown
if (typeof process !== "undefined") {
  process.on("SIGTERM", () => {
    cleanupServerHealthMonitoring();
  });

  process.on("SIGINT", () => {
    cleanupServerHealthMonitoring();
  });
}
