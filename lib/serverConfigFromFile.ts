/**
 * Server-side: read public/js/config.js as the single source of truth for URLs.
 * Parses window.env = { ... } so SSR and API routes use the same values as the client.
 */

import { readFileSync, existsSync } from "fs";
import { join } from "path";

export interface ServerConfigEnv {
  BACKEND_URL: string;
  APP_URL: string;
  STRAPI_URL: string;
  STRIPE_PUBLISHABLE_KEY: string;
  GOOGLE_CLIENT_ID: string;
  MAIN_DOMAIN: string;
  SUPPORT_CHAT_URL: string;
  OPEN_PANEL_CLIENT_ID: string;
  OPEN_PANEL_API_URL: string;
}

let cached: ServerConfigEnv | null = null;

function extractObjectFromConfigJs(content: string): string {
  const start = content.indexOf("window.env = {");
  if (start === -1) return "{}";
  const braceStart = content.indexOf("{", start);
  if (braceStart === -1) return "{}";
  let depth = 0;
  let end = braceStart;
  for (let i = braceStart; i < content.length; i++) {
    const c = content[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  return content.slice(braceStart, end);
}

/**
 * Returns config from public/js/config.js. Cached after first read.
 */
export function getServerConfigFromFile(): ServerConfigEnv {
  if (cached) return cached;

  const configPath = join(process.cwd(), "public", "js", "config.js");
  if (!existsSync(configPath)) {
    const empty: ServerConfigEnv = {
      BACKEND_URL: "",
      APP_URL: "",
      STRAPI_URL: "",
      STRIPE_PUBLISHABLE_KEY: "",
      GOOGLE_CLIENT_ID: "",
      MAIN_DOMAIN: "https://www.pinegen.ai",
      SUPPORT_CHAT_URL: "",
      OPEN_PANEL_CLIENT_ID: "",
      OPEN_PANEL_API_URL: "",
    };
    cached = empty;
    return empty;
  }

  try {
    const content = readFileSync(configPath, "utf-8");
    const objStr = extractObjectFromConfigJs(content);
    // eslint-disable-next-line no-new-func
    const env = new Function("return " + objStr)() as ServerConfigEnv;
    cached = {
      BACKEND_URL: env.BACKEND_URL ?? "",
      APP_URL: env.APP_URL ?? "",
      STRAPI_URL: env.STRAPI_URL ?? "",
      STRIPE_PUBLISHABLE_KEY: env.STRIPE_PUBLISHABLE_KEY ?? "",
      GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID ?? "",
      MAIN_DOMAIN: env.MAIN_DOMAIN ?? "https://www.pinegen.ai",
      SUPPORT_CHAT_URL: env.SUPPORT_CHAT_URL ?? "",
      OPEN_PANEL_CLIENT_ID: env.OPEN_PANEL_CLIENT_ID ?? "",
      OPEN_PANEL_API_URL: env.OPEN_PANEL_API_URL ?? "",
    };
    return cached;
  } catch (err) {
    console.error("Error reading public/js/config.js:", err);
    cached = {
      BACKEND_URL: "",
      APP_URL: "",
      STRAPI_URL: "",
      STRIPE_PUBLISHABLE_KEY: "",
      GOOGLE_CLIENT_ID: "",
      MAIN_DOMAIN: "https://www.pinegen.ai",
      SUPPORT_CHAT_URL: "",
      OPEN_PANEL_CLIENT_ID: "",
      OPEN_PANEL_API_URL: "",
    };
    return cached;
  }
}

export function clearServerConfigCache(): void {
  cached = null;
}
