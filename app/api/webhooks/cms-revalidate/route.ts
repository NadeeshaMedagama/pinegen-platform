import { NextResponse } from "next/server";
import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import { invalidateAllRouteSeoBulkCache } from "@/lib/cms/all-route-seo-bulk";
import type { CmsPageKey } from "@/lib/cms/types";
import { serverLogger } from "@/lib/serverLogger";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!secret) {
      await serverLogger.error("[CMS Webhook] SUPABASE_SERVICE_ROLE_KEY is not configured on the frontend.");
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { page, locale, envKey, routePath } = body;

    if (!page || !locale || !envKey) {
      return NextResponse.json({ error: "Missing required fields: page, locale, envKey" }, { status: 400 });
    }

    const cache = getCmsCacheService();
    
    // Revalidate the specific page/locale CMS data
    cache.revalidateCmsPage(page as CmsPageKey, locale, envKey);

    // Revalidate SEO metadata if applicable
    if (routePath) {
      cache.revalidateRouteSeo(routePath, envKey);
      invalidateAllRouteSeoBulkCache(envKey);
    }

    await serverLogger.info("[CMS Webhook] Successfully invalidated frontend cache", { page, locale, envKey, routePath });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Unknown error";
    await serverLogger.error("[CMS Webhook] Error during cache invalidation", err instanceof Error ? err : new Error(String(err)));
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
