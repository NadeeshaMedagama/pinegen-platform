import { createHash } from "crypto";
import type { NextRequest } from "next/server";
import { parse } from "cookie";
import {
  TRIAL_DEVICE_COOKIE,
  TRIAL_DEVICE_HEADER,
} from "@/lib/referral/constants";
import type { RequestIdentity } from "@/lib/referral/collections";

/**
 * Resolve device id using the same approach as trial credits:
 * header X-Trial-Device-Id first, then cookie trial_device_id.
 */
export function getDeviceIdFromRequest(req: NextRequest): string | null {
  const header =
    req.headers.get("X-Trial-Device-Id") ||
    req.headers.get(TRIAL_DEVICE_HEADER);
  if (header && header.trim().length >= 8) {
    return header.trim();
  }

  const cookies = parse(req.headers.get("cookie") || "");
  const cookieId = cookies[TRIAL_DEVICE_COOKIE];
  if (cookieId && cookieId.trim().length >= 8) {
    return cookieId.trim();
  }

  return null;
}

export function getClientIp(req: NextRequest): string | null {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    null
  );
}

export function getUserAgent(req: NextRequest): string {
  return req.headers.get("user-agent") || "";
}

/** SHA256 hash - never store raw device id in referral collections. */
export function hashDeviceFingerprint(
  deviceId: string | null,
  ipAddress: string | null,
): string {
  const payload = `${deviceId || "no-device"}|${ipAddress || "no-ip"}`;
  return createHash("sha256").update(payload).digest("hex");
}

export function resolveRequestIdentity(req: NextRequest): RequestIdentity {
  return resolveRequestIdentityWithDeviceId(req);
}

export function resolveRequestIdentityWithDeviceId(
  req: NextRequest,
  deviceIdOverride?: string | null,
): RequestIdentity {
  const ipAddress = getClientIp(req);
  const deviceId = deviceIdOverride ?? getDeviceIdFromRequest(req);
  return {
    ipAddress,
    userAgent: getUserAgent(req),
    deviceId,
    fingerprintHash: hashDeviceFingerprint(deviceId, ipAddress),
  };
}

export function readRefCodeFromRequest(req: NextRequest): string | null {
  const queryRef = req.nextUrl.searchParams.get("ref");
  if (queryRef && queryRef.trim()) {
    return queryRef.trim().toUpperCase();
  }

  return readRefCodeFromCookie(req);
}

/** Signup attribution: ref must come from a prior tracked visit (capture sets this cookie) or query param. */
export function readRefCodeForSignupAttribution(req: NextRequest): string | null {
  const fromCookie = readRefCodeFromCookie(req);
  if (fromCookie) return fromCookie;

  try {
    const queryRef =
      req.nextUrl?.searchParams?.get("ref") ||
      req.nextUrl?.searchParams?.get("affiliate") ||
      req.nextUrl?.searchParams?.get("partner") ||
      req.nextUrl?.searchParams?.get("code");
    if (queryRef && queryRef.trim()) {
      return queryRef.trim().toUpperCase();
    }
  } catch {
    // Non-blocking
  }

  return null;
}

function readRefCodeFromCookie(req: NextRequest): string | null {
  try {
    const cookies = parse(req.headers.get("cookie") || "");
    const raw =
      cookies.ref_code ||
      cookies.partner_code ||
      cookies.affiliate_code ||
      cookies.ref;
    if (!raw) return null;
    const code = raw.trim().toUpperCase();
    return code.length > 0 ? code : null;
  } catch {
    return null;
  }
}
