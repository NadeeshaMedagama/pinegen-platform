import { CMS_PRODUCTION_CONTENT_ENV } from "@/lib/cms/environment";

/**
 * Resolve CMS seed target namespace(s).
 * Defaults to production only - local/qa namespaces are no longer used.
 */
export function resolveCmsSeedEnvKeys(): string[] {
  const explicit = process.env.CMS_ENV?.trim().toLowerCase();
  if (explicit === "preview") return ["prod__preview"];
  if (explicit === "both" || explicit === "all" || explicit === "every") {
    return ["prod", "prod__preview"];
  }
  if (explicit?.includes(",")) {
    return explicit
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
  }
  if (explicit) return [explicit];
  return [CMS_PRODUCTION_CONTENT_ENV];
}

export function resolveCmsSeedEnvironmentKey(): string {
  const keys = resolveCmsSeedEnvKeys();
  return keys[0] ?? CMS_PRODUCTION_CONTENT_ENV;
}
