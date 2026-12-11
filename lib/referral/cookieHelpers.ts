import { serialize } from "cookie";
import type { NextRequest, NextResponse } from "next/server";
import {
  REF_CODE_COOKIE,
  REF_CODE_COOKIE_MAX_AGE,
} from "@/lib/referral/constants";
import { buildTrialDeviceIdCookieHeader } from "@/lib/trialDeviceIdServer";

export function buildRefCodeCookieHeader(
  code: string,
  req: NextRequest,
): string {
  const protocol = req.headers.get("x-forwarded-proto") || "https";
  const secure = protocol === "https";

  return serialize(REF_CODE_COOKIE, code.trim().toUpperCase(), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: REF_CODE_COOKIE_MAX_AGE,
  });
}

export function attachRefCodeCookie(
  res: NextResponse,
  code: string,
  req: NextRequest,
): void {
  res.headers.append("Set-Cookie", buildRefCodeCookieHeader(code, req));
}

export function buildClearRefCodeCookieHeader(req: NextRequest): string {
  const protocol = req.headers.get("x-forwarded-proto") || "https";
  const secure = protocol === "https";

  return serialize(REF_CODE_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function clearRefCodeCookie(
  res: NextResponse,
  req: NextRequest,
): void {
  res.headers.append("Set-Cookie", buildClearRefCodeCookieHeader(req));
}

/** Persist trial_device_id early so signup/referral fraud checks share trial's device identity. */
export function attachTrialDeviceIdCookie(
  res: NextResponse,
  req: NextRequest,
  deviceId: string,
): void {
  res.headers.append(
    "Set-Cookie",
    buildTrialDeviceIdCookieHeader(deviceId, req),
  );
}
