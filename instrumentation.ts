/**
 * Runs once when the Next.js server starts. Ensures server config (from
 * public/js/config.js) is available to API routes and other server code
 * that use getConfig() before any layout runs.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installAbortGuard } = await import("./lib/installAbortGuard");
    installAbortGuard();
    await import("./lib/setServerConfig");
    // Background Mongo drain is for production; skip in local dev to reduce I/O and DB load.
    if (process.env.NODE_ENV !== "development") {
      const { startPendingAttributionScheduler } = await import(
        "./lib/referral/pendingAttributionDrain"
      );
      startPendingAttributionScheduler();
    }
  }
}
