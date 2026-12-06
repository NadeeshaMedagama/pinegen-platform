import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";
import { fetchFaqFromCms } from "@/lib/faq";

/**
 * FAQ API - reads from Supabase CMS (single source of truth).
 * Pass ?locale=us|uk|au|sg|en for country-specific content.
 */
export async function GET(req: NextRequest) {
  try {
    const locale =
      req.nextUrl.searchParams.get("locale")?.trim().toLowerCase() || "en";
    const data = await fetchFaqFromCms(locale);

    if (!data) {
      await serverLogger.warn("[FAQ API] No FAQ CMS data for locale", {
        locale,
      });
      return NextResponse.json(
        { categories: [], faqsByCategory: {} },
        {
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        },
      );
    }

    const response = {
      ...data,
      ...(process.env.NODE_ENV === "development" && {
        _debug: {
          locale,
          source: "cms",
          categoriesCount: data.categories.length,
          faqItemsCount: Object.values(data.faqsByCategory).flat().length,
        },
      }),
    };

    const nextResponse = NextResponse.json(response);
    nextResponse.headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate",
    );
    nextResponse.headers.set("Pragma", "no-cache");
    nextResponse.headers.set("Expires", "0");
    return nextResponse;
  } catch (error: unknown) {
    await serverLogger.error("[FAQ API] Unexpected error", error as Error);
    return NextResponse.json(
      {
        error: "Failed to fetch FAQs",
        ...(process.env.NODE_ENV === "development" &&
          error instanceof Error && { details: error.message }),
      },
      { status: 500 },
    );
  }
}
