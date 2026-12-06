import { NextRequest, NextResponse } from "next/server";
import { ROUTES } from "@/lib/routes";
import { getPublicSiteOrigin } from "@/lib/publicSiteUrl";
import {
  attachReferralLandingCookies,
  normalizeReferralCode,
} from "@/lib/referral/processReferralLanding";
import { ensureTrialDeviceIdForRequest } from "@/lib/trialDeviceIdServer";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { deviceId, shouldSetCookie } = ensureTrialDeviceIdForRequest(req);

  const redirectPath = ROUTES.SIGNUP;

  try {
    const { code: rawCode } = await context.params;
    const code = normalizeReferralCode(rawCode);

    if (!code) {
      const targetUrl = new URL(redirectPath, getPublicSiteOrigin());
      return NextResponse.redirect(targetUrl);
    }

    const { connectToDatabase } = await import("@/lib/mongodb");
    const { db } = await connectToDatabase();
    const { trackPartnerLinkClick } = await import(
      "@/lib/partnerships/partnerAttribution"
    );
    const result = await trackPartnerLinkClick(db, rawCode);

    const finalUrl = new URL(redirectPath, getPublicSiteOrigin());
    finalUrl.searchParams.set("ref", result.code || code);
    const res = NextResponse.redirect(finalUrl);

    attachReferralLandingCookies(res, req, {
      refCode: result.code || code,
      deviceId,
      setDeviceCookie: shouldSetCookie,
    });

    return res;
  } catch (error) {
    console.error("[p/code] error:", error);
    const targetUrl = new URL(ROUTES.SIGNUP, getPublicSiteOrigin());
    const res = NextResponse.redirect(targetUrl);
    attachReferralLandingCookies(res, req, {
      deviceId,
      setDeviceCookie: shouldSetCookie,
    });
    return res;
  }
}
