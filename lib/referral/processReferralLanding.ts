import type { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getReferrerByCode } from "@/lib/referral/consolidated/customerReferral";
import { handleReferralClick } from "@/lib/referral/clickHandler";
import {
  attachRefCodeCookie,
  attachTrialDeviceIdCookie,
  clearRefCodeCookie,
} from "@/lib/referral/cookieHelpers";
import { resolveRequestIdentityWithDeviceId } from "@/lib/referral/deviceIdentity";
import { ensureReferralIndexes } from "@/lib/referral/indexes";
import { ensureTrialDeviceIdForRequest } from "@/lib/trialDeviceIdServer";

export function normalizeReferralCode(rawCode: string | null | undefined): string {
  const raw = (rawCode || "").trim();
  if (!raw) return "";

  try {
    return decodeURIComponent(raw).trim().toUpperCase();
  } catch {
    return "";
  }
}

export async function trackReferralCodeVisit(
  req: NextRequest,
  rawCode: string,
  providedDeviceId?: string,
): Promise<{ code: string; tracked: boolean }> {
  const code = normalizeReferralCode(rawCode);
  if (!code) return { code: "", tracked: false };

  const deviceId = providedDeviceId ?? ensureTrialDeviceIdForRequest(req).deviceId;
  const { db } = await connectToDatabase();
  await ensureReferralIndexes(db);
  const referrer = await getReferrerByCode(db, code);
  if (!referrer) return { code, tracked: false };

  const identity = resolveRequestIdentityWithDeviceId(req, deviceId);
  await handleReferralClick(db, referrer, identity);

  return { code, tracked: true };
}

export function attachReferralLandingCookies(
  res: NextResponse,
  req: NextRequest,
  options: {
    refCode?: string;
    deviceId?: string;
    setDeviceCookie?: boolean;
  },
): void {
  if (options.refCode) {
    attachRefCodeCookie(res, options.refCode, req);
  }
  if (options.deviceId && options.setDeviceCookie) {
    attachTrialDeviceIdCookie(res, req, options.deviceId);
  }
}

export async function applyReferralLanding(
  req: NextRequest,
  res: NextResponse,
  rawCode: string,
  providedDeviceId?: string,
  providedShouldSetCookie?: boolean,
): Promise<{ code: string; tracked: boolean }> {
  const deviceId = providedDeviceId ?? ensureTrialDeviceIdForRequest(req).deviceId;
  const shouldSetCookie = providedShouldSetCookie ?? ensureTrialDeviceIdForRequest(req).shouldSetCookie;
  const result = await trackReferralCodeVisit(req, rawCode, deviceId);

  attachReferralLandingCookies(res, req, {
    refCode: result.tracked ? result.code : undefined,
    deviceId,
    setDeviceCookie: shouldSetCookie,
  });

  if (!result.tracked) {
    clearRefCodeCookie(res, req);
  }

  return result;
}
