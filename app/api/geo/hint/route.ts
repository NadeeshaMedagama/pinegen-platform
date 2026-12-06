import { NextRequest, NextResponse } from "next/server";
import { regions, type RegionCode } from "@/config/regions";
import {
  countryToRegion,
  getCookieValue,
  isManualRegionSelection,
  readCfCountry,
} from "@/lib/geo/cloudflare-region";
import {
  GEO_OPTOUT_COOKIE,
  REGION_COOKIE_NAME,
} from "@/lib/geo/geo-constants";
import { checkPublicGeoApiRateLimit } from "@/lib/geo/public-api-guard";

function parseSavedRegion(cookieHeader: string): RegionCode | null {
  const value = getCookieValue(cookieHeader, REGION_COOKIE_NAME)?.trim();
  if (value && value in regions) return value as RegionCode;
  return null;
}

function isOptedOut(cookieHeader: string): boolean {
  if (getCookieValue(cookieHeader, GEO_OPTOUT_COOKIE) === "1") return true;
  return getCookieValue(cookieHeader, REGION_COOKIE_NAME) === "global";
}

export async function GET(request: NextRequest) {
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

  const isProduction = process.env.NODE_ENV === "production";
  const devCountryOverride = isProduction
    ? null
    : request.nextUrl.searchParams.get("cf_country");

  const cookieHeader = request.headers.get("cookie") || "";
  const cfCountry = readCfCountry(request.headers, devCountryOverride);
  const detectedRegion = countryToRegion(cfCountry);
  const savedRegion = parseSavedRegion(cookieHeader);
  const manual = isManualRegionSelection(cookieHeader);
  const optOut = isOptedOut(cookieHeader);

  return NextResponse.json(
    {
      detectedRegion,
      savedRegion,
      manual,
      optOut,
      country: cfCountry,
    },
    {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    },
  );
}
