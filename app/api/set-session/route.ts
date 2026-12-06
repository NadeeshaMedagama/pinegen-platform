import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRedirectBaseUrl } from "@/lib/configServer";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { appendAuthCookie } from "@/lib/authSession";

/**
 * GET /api/set-session?code=xxx
 * One-time endpoint to set auth_token cookie and redirect.
 * Used after Google (or other) login so the cookie is set on a full document
 * navigation (not fetch), ensuring it is stored before the user lands on /pricing or /app.
 * Lives outside /api/auth/ so it is never handled by the NextAuth catch-all [...nextauth].
 */
export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code || !code.trim()) {
      const base = getRedirectBaseUrl(request);
      const loginUrl = `${base}/login`;
      return NextResponse.redirect(loginUrl);
    }

    const { db } = await connectToDatabase();

    const doc = await db.collection("one_time_auth").findOneAndDelete({
      code: code.trim(),
      expiresAt: { $gt: new Date() },
    });

    if (!doc || !doc.sessionToken) {
      const base = getRedirectBaseUrl(request);
      const loginUrl = `${base}/login`;
      return NextResponse.redirect(loginUrl);
    }

    // Allow optional ?redirect= for login?returnUrl=... flow (safe allowlist only)
    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const allowedRedirect =
      redirectParam && isAllowedPostLoginReturnUrl(redirectParam);
    const redirectPath = allowedRedirect
      ? redirectParam
      : (doc.redirectPath || "/app");

    const base = getRedirectBaseUrl(request);
    const path = redirectPath.startsWith("/") ? redirectPath : `/${redirectPath}`;
    const redirectUrl = `${base}${path}`;

    const response = NextResponse.redirect(redirectUrl, { status: 302 });
    appendAuthCookie(response, request, doc.sessionToken);

    return response;
  } catch (error) {
    console.error("Set-session error:", error);
    const base = getRedirectBaseUrl(request);
    const loginUrl = `${base}/login`;
    return NextResponse.redirect(loginUrl);
  }
}
