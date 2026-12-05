import { NextResponse } from "next/server";
import { discoverCmsSeoRoutes } from "@/app/lib/sitemap/discoverAppRoutes";
import { requireCmsEditor } from "@/lib/cms/cms-api-guard";

/** Discover marketing paths that support CMS route SEO. */
export async function GET(req: Request) {
  const auth = await requireCmsEditor(req, "read");
  if (auth instanceof NextResponse) return auth;
  const routes = discoverCmsSeoRoutes().map((r) => r.path);
  return NextResponse.json({ paths: routes });
}
