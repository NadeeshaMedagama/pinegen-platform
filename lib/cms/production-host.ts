type ParsedCmsHost = {
  host: string;
  origin: string;
};

function parseCmsHostEntry(raw: string): ParsedCmsHost | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const withProtocol = trimmed.includes("://")
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (!url.hostname) return null;
    const protocol =
      url.protocol === "http:" || url.protocol === "https:"
        ? url.protocol
        : "https:";
    return {
      host: url.host.toLowerCase(),
      origin: `${protocol}//${url.host}`,
    };
  } catch {
    return null;
  }
}

/** The single hosted CMS editor hostname (Save/Publish/Delete enabled here only). */
export const HOSTED_CMS_EDITOR_HOST = "content.qa.pinegen.ai";

function parseCmsHostEntriesFromEnv(): ParsedCmsHost[] {
  const raw = process.env.CMS_PRODUCTION_WRITE_HOSTS?.trim();
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => parseCmsHostEntry(entry))
    .filter((entry): entry is ParsedCmsHost => entry !== null);
}

/** Hostnames allowed to save drafts, publish, and delete history. */
export function cmsProductionWriteHostsFromEnv(): string[] {
  const fromEnv = parseCmsHostEntriesFromEnv().map((entry) => entry.host);
  if (fromEnv.length > 0) return fromEnv;
  return [HOSTED_CMS_EDITOR_HOST];
}

/** Primary hosted CMS origin for UI, e.g. https://content.qa.pinegen.ai */
export function cmsProductionOriginFromEnv(): string {
  const parsed = parseCmsHostEntriesFromEnv();
  if (parsed[0]) return parsed[0].origin;
  return `https://${HOSTED_CMS_EDITOR_HOST}`;
}

/** @deprecated Use cmsProductionOriginFromEnv - kept for callers expecting a host label. */
export function cmsProductionHostFromEnv(): string {
  return cmsProductionOriginFromEnv();
}
