import { NextRequest, NextResponse } from "next/server";
import { parse } from "cookie";
import {
  appendPreservedQueryParams,
  buildAppUpgradeModalPath,
  buildUpgradeAuthEntryPath,
} from "@/lib/appDeepLinks";

/**
 * Marketing email CTA: `/go/upgrade` → /app with Pricing Plans modal.
 */
export async function GET(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  const isAuthenticated =
    Boolean(token) && token.trim() !== "" && token !== "undefined";

  const appUrl = new URL(buildAppUpgradeModalPath(), request.url);
  appendPreservedQueryParams(appUrl.searchParams, request.nextUrl.searchParams);

  if (isAuthenticated) {
    const response = NextResponse.redirect(appUrl);
    response.headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate",
    );
    return response;
  }

  const authUrl = new URL(buildUpgradeAuthEntryPath(true), request.url);
  appendPreservedQueryParams(authUrl.searchParams, request.nextUrl.searchParams);

  const response = NextResponse.redirect(authUrl);
  response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  return response;
}
