import { NextResponse } from "next/server";
import { loadAllRouteSeoBulk } from "@/lib/cms/all-route-seo-bulk";
import { requireCmsPermission } from "@/lib/cms/cms-api-guard";
import {
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
} from "@/lib/cms/environment";

/** Bulk merged SEO rows for the Meta & SEO dashboard tab. */
export async function GET(req: Request) {
  const auth = await requireCmsPermission(req, "content:read", "bulk");
  if (auth instanceof NextResponse) return auth;

  const envKey = cmsEnvironmentKeyFromRequest(req);
  const previewEnv = cmsPreviewEnvironmentKey(envKey);
  const seo = await loadAllRouteSeoBulk(envKey, previewEnv, auth.userId);

  return NextResponse.json(
    seo,
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
