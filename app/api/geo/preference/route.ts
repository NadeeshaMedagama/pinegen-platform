import { NextRequest, NextResponse } from "next/server";
import { regions, type RegionCode } from "@/config/regions";
import {
  buildGeoOptOutSetCookieHeader,
  buildRegionManualSetCookieHeader,
  buildRegionSetCookieHeader,
} from "@/lib/geo/cloudflare-region";
import { isSameOriginGeoPreferenceRequest } from "@/lib/geo/geo-preference-guard";
import { checkPublicGeoApiRateLimit } from "@/lib/geo/public-api-guard";

function isRegionCode(value: unknown): value is RegionCode {
  return typeof value === "string" && value in regions;
}

export async function POST(request: NextRequest) {
  if (!isSameOriginGeoPreferenceRequest(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rate = checkPublicGeoApiRateLimit(request);
  if (rate.allowed === false) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let body: { region?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const region = body.region;
  if (!isRegionCode(region)) {
    return NextResponse.json({ error: "Invalid region" }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true, region });
  response.headers.append("Set-Cookie", buildRegionSetCookieHeader(region));

  if (region === "global") {
    response.headers.append("Set-Cookie", buildGeoOptOutSetCookieHeader(true));
    response.headers.append("Set-Cookie", buildRegionManualSetCookieHeader(false));
    return response;
  }

  response.headers.append("Set-Cookie", buildGeoOptOutSetCookieHeader(false));
  response.headers.append("Set-Cookie", buildRegionManualSetCookieHeader(true));
  return response;
}
