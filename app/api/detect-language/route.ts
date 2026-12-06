import { NextRequest, NextResponse } from "next/server";

/**
 * @deprecated Removed - geo routing uses CF-IPCountry at the edge.
 * Kept as 410 so stale clients fail fast instead of hitting ip-api.com.
 */
export async function GET(_request: NextRequest) {
  return NextResponse.json(
    {
      error: "Gone",
      message:
        "Language detection API removed. Geo routing uses Cloudflare CF-IPCountry.",
    },
    { status: 410 },
  );
}
