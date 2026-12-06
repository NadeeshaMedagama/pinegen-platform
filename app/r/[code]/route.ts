import { NextRequest, NextResponse } from "next/server";
import { ROUTES } from "@/lib/routes";
import { getPublicSiteOrigin } from "@/lib/publicSiteUrl";
import {
  applyReferralLanding,
  attachReferralLandingCookies,
  normalizeReferralCode,
} from "@/lib/referral/processReferralLanding";
import { ensureTrialDeviceIdForRequest } from "@/lib/trialDeviceIdServer";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { deviceId, shouldSetCookie } = ensureTrialDeviceIdForRequest(req);
  
  // As per user choice, always redirect to signup.
  const redirectPath = ROUTES.SIGNUP;

  try {
    const { code: rawCode } = await context.params;
    const code = normalizeReferralCode(rawCode);

    if (!code) {
      const targetUrl = new URL(redirectPath, getPublicSiteOrigin());
      return NextResponse.redirect(targetUrl);
    }

    const { trackReferralCodeVisit } = await import("@/lib/referral/processReferralLanding");
    const result = await trackReferralCodeVisit(req, rawCode, deviceId);

    const finalUrl = new URL(redirectPath, getPublicSiteOrigin());
    const res = NextResponse.redirect(finalUrl);
    
    // Attach referral landing cookies so attribution is preserved
    attachReferralLandingCookies(res, req, {
      refCode: result.tracked ? result.code : code,
      deviceId,
      setDeviceCookie: shouldSetCookie,
    });
    
    return res;
  } catch (error) {
    console.error("[r/code] error:", error);
    const targetUrl = new URL(ROUTES.SIGNUP, getPublicSiteOrigin());
    const res = NextResponse.redirect(targetUrl);
    attachReferralLandingCookies(res, req, {
      deviceId,
      setDeviceCookie: shouldSetCookie,
    });
    return res;
  }
}
