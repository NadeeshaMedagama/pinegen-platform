import { NextRequest, NextResponse } from "next/server";
import { parse } from "cookie";
import { ROUTES } from "@/lib/routes";
import { getRedirectBaseUrl } from "@/lib/configServer";

export async function GET(req: NextRequest) {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;

  const baseUrl = getRedirectBaseUrl(req);

  if (token) {
    return NextResponse.redirect(new URL(ROUTES.APP, baseUrl));
  } else {
    return NextResponse.redirect(new URL("/signup?returnUrl=/pricing&signupOnly=true", baseUrl));
  }
}
