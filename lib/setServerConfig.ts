/**
 * Server-only: sets global getter for config so app/utils/config.ts
 * can read from public/js/config.js on the server without importing "fs"
 * (which would break the client bundle).
 * Import this only from server code (e.g. root layout).
 */
import type { ServerConfigEnv } from "./serverConfigFromFile";
import { getServerConfigFromFile } from "./serverConfigFromFile";

declare global {
  var __getServerConfig: (() => ServerConfigEnv) | undefined;
}

if (typeof globalThis !== "undefined") {
  (globalThis as any).__getServerConfig = getServerConfigFromFile;
}
