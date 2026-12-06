import { cookies } from "next/headers";
import {
  CMS_PREVIEW_COOKIE,
  CMS_PREVIEW_OWNER_COOKIE,
  cmsContentStorageEnvKey,
  cmsPreviewEnvironmentKey,
} from "@/lib/cms/environment";
import { verifyCmsPreviewToken } from "@/lib/cms/session";

export type CmsStorageContext = {
  envKey: string;
  liveEnvKey: string;
  previewOwnerId: string | null;
};

/** Active CMS namespace and optional editor owner for this request. */
export async function resolveCmsStorageContext(): Promise<CmsStorageContext> {
  const liveEnvKey = cmsContentStorageEnvKey();
  let jar: Awaited<ReturnType<typeof cookies>> | null = null;
  try {
    jar = await cookies();
  } catch {
    return {
      envKey: liveEnvKey,
      liveEnvKey,
      previewOwnerId: null,
    };
  }

  const preview =
    jar.get(CMS_PREVIEW_COOKIE)?.value === "1" ||
    jar.get(CMS_PREVIEW_COOKIE)?.value === "true";
  const previewOwner = preview
    ? verifyCmsPreviewToken(jar.get(CMS_PREVIEW_OWNER_COOKIE)?.value)
    : null;

  return preview && previewOwner
    ? {
        envKey: cmsPreviewEnvironmentKey(liveEnvKey),
        liveEnvKey,
        previewOwnerId: previewOwner.userId,
      }
    : {
        envKey: liveEnvKey,
        liveEnvKey,
        previewOwnerId: null,
      };
}

/** Active CMS namespace key (live or `*__preview`) for this request. */
export async function resolveCmsStorageEnvKey(): Promise<string> {
  return (await resolveCmsStorageContext()).envKey;
}

export function cmsPreviewRowMatchesOwner(
  row: Record<string, unknown> | null,
  previewOwnerId: string | null,
): boolean {
  if (!row || !previewOwnerId) return true;
  return row.draftOwnerId === previewOwnerId;
}
