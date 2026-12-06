import { NextResponse } from "next/server";
import { requireCmsEditor } from "@/lib/cms/cms-api-guard";
import { isCmsPageAvailableForLocale } from "@/lib/cms/region-page-config";
import { isEditableCmsPage } from "@/lib/cms/parse-cms-payload";
import { seedCmsPageFromMessages } from "@/lib/cms/seed-from-messages";
import { SupabaseCmsRepository } from "@/lib/cms/repository/SupabaseCmsRepository";
import { cmsEnvironmentKeyFromRequest } from "@/lib/cms/environment";
import { CMS_STORAGE_META_KEYS } from "@/lib/cms/history-store";

/** Friendly starter text from translation files (when the database is still empty). */
export async function GET(req: Request) {
  const auth = await requireCmsEditor(req, "read");
  if (auth instanceof NextResponse) return auth;
  const { searchParams } = new URL(req.url);
  const page = searchParams.get("page");
  const locale = (searchParams.get("locale") || "en").trim().toLowerCase();
  if (!isEditableCmsPage(page)) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 });
  }
  if (!isCmsPageAvailableForLocale(page, locale)) {
    return NextResponse.json(
      { error: "Page not available for this locale" },
      { status: 400 },
    );
  }
  let defaults = seedCmsPageFromMessages(page, locale);

  if (page === "features" && locale !== "en") {
    try {
      const repo = new SupabaseCmsRepository();
      const envKey = cmsEnvironmentKeyFromRequest(req);
      const usOrEn =
        (await repo.findPage("features", "us", envKey)) ??
        (await repo.findPage("features", "en", envKey));
      if (usOrEn) {
        const cleaned: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(usOrEn)) {
          if (!CMS_STORAGE_META_KEYS.has(k) && k !== "updatedAt" && k !== "updatedBy" && k !== "revision") {
            cleaned[k] = v;
          }
        }
        defaults = { ...defaults, ...cleaned };
      }
    } catch {
      // Ignore database errors and fall back to seedCmsPageFromMessages
    }
  }

  return NextResponse.json({ defaults });
}
