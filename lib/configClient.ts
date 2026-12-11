/**
 * Client-side configuration utility.
 * All URLs come from public/js/config.js (window.env) via getConfig().
 * No env keys or /api/config - config.js is the single source.
 */

import getConfig from "@/app/utils/config";

/**
 * Get App URL from window.env (public/js/config.js)
 */
export function getAppUrl(): string {
  return getConfig().APP_URL || "https://www.pinegen.ai";
}

/**
 * Get Strapi URL from window.env (public/js/config.js)
 */
export function getStrapiUrl(): string {
  return getConfig().STRAPI_URL || "";
}

/** Async form for backward compatibility; resolves immediately from config.js */
export async function getAppUrlAsync(): Promise<string> {
  return getAppUrl();
}

/** Async form for backward compatibility; resolves immediately from config.js */
export async function getStrapiUrlAsync(): Promise<string> {
  return getStrapiUrl();
}
