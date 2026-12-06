import { NextRequest, NextResponse } from "next/server";
import { checkPublicGeoApiRateLimit } from "@/lib/geo/public-api-guard";

export async function GET(request: NextRequest) {
  const rate = checkPublicGeoApiRateLimit(request);
  if (rate.allowed === false) {
    return NextResponse.json(
      { ip: null, error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  // Legacy helper - do not expose client IPs in production responses.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ ip: null });
  }

  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null;

  return NextResponse.json({ ip });
}
