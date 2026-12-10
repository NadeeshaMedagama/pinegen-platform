/**
 * Aborted client requests (browser refresh/navigation away mid-request) surface
 * as `Error: aborted` with `code: 'ECONNRESET'`. Left unhandled, these become
 * uncaughtExceptions that crash the whole dev/prod server. They are benign, so
 * we swallow only this specific case and let everything else propagate.
 *
 * This lives in its own module (dynamically imported from instrumentation.ts on
 * the Node.js runtime only) so that `process.on` is never bundled into the Edge
 * runtime build, where Node APIs are unsupported.
 */
export function isBenignAbort(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  if (!e) return false;
  return (
    e.code === "ECONNRESET" ||
    e.code === "ERR_STREAM_PREMATURE_CLOSE" ||
    e.message === "aborted"
  );
}

export function installAbortGuard() {
  const g = globalThis as unknown as { __abortGuardInstalled?: boolean };
  if (g.__abortGuardInstalled) return;
  g.__abortGuardInstalled = true;

  process.on("uncaughtException", (err) => {
    if (isBenignAbort(err)) {
      console.warn(
        `[abort-guard] Ignored benign connection-abort error: ${(err as Error)?.message ?? err}`
      );
      return;
    }
    console.error("[abort-guard] Uncaught exception:", err);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    if (isBenignAbort(reason)) {
      console.warn(
        `[abort-guard] Ignored benign connection-abort rejection: ${(reason as Error)?.message ?? reason}`
      );
      return;
    }
    console.error("[abort-guard] Unhandled rejection:", reason);
    process.exit(1);
  });
}
