/**
 * Server-side public config (CJS) for use in Node (e.g. config/middlewares.js).
 * Single source: public/js/config.js - no process.env for these URLs.
 */
const fs = require("fs");
const path = require("path");

const DEFAULT_MAIN_DOMAIN = "https://www.pinegen.ai";

let cached = null;

function loadConfigFromFile() {
  if (cached) return cached;
  const configPath = path.join(process.cwd(), "public", "js", "config.js");
  try {
    if (!fs.existsSync(configPath)) {
      cached = {
        MAIN_DOMAIN: DEFAULT_MAIN_DOMAIN,
        APP_URL: "",
        STRAPI_URL: "",
      };
      return cached;
    }
    const content = fs.readFileSync(configPath, "utf-8");
    const start = content.indexOf("window.env = {");
    const braceStart = start === -1 ? -1 : content.indexOf("{", start);
    if (braceStart === -1) {
      cached = {
        MAIN_DOMAIN: DEFAULT_MAIN_DOMAIN,
        APP_URL: "",
        STRAPI_URL: "",
      };
      return cached;
    }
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
    const objStr = content.slice(braceStart, end);
    const env = new Function("return " + objStr)();
    cached = {
      MAIN_DOMAIN: env.MAIN_DOMAIN || DEFAULT_MAIN_DOMAIN,
      APP_URL: env.APP_URL || "",
      STRAPI_URL: env.STRAPI_URL || "",
    };
    return cached;
  } catch (err) {
    console.error("Error reading public/js/config.js:", err);
    cached = {
      MAIN_DOMAIN: DEFAULT_MAIN_DOMAIN,
      APP_URL: "",
      STRAPI_URL: "",
    };
    return cached;
  }
}

function getMainDomain() {
  return loadConfigFromFile().MAIN_DOMAIN;
}

function getAppUrl() {
  return loadConfigFromFile().APP_URL;
}

function getStrapiUrl() {
  return loadConfigFromFile().STRAPI_URL;
}

module.exports = {
  getMainDomain,
  getAppUrl,
  getStrapiUrl,
  DEFAULT_MAIN_DOMAIN,
};
