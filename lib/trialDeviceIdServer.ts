import { randomUUID } from "crypto";
import { parse, serialize } from "cookie";
import type { NextRequest } from "next/server";
import {
  TRIAL_DEVICE_COOKIE_MAX_AGE_SEC,
  TRIAL_DEVICE_COOKIE_NAME,
} from "@/lib/trialDeviceId";

const MIN_DEVICE_ID_LENGTH = 8;

/** Server: read trial device id from request header or cookie (same rules as referral). */
export function getTrialDeviceIdFromRequest(req: NextRequest): string | null {
  const header =
    req.headers.get("X-Trial-Device-Id") ||
    req.headers.get("x-trial-device-id");
  if (header && header.trim().length >= MIN_DEVICE_ID_LENGTH) {
    return header.trim();
  }

  const cookies = parse(req.headers.get("cookie") || "");
  const cookieId = cookies[TRIAL_DEVICE_COOKIE_NAME];
  if (cookieId && cookieId.trim().length >= MIN_DEVICE_ID_LENGTH) {
    return cookieId.trim();
  }

  return null;
}

/** Server: reuse existing device id or create one for this browser session. */
export function ensureTrialDeviceIdForRequest(req: NextRequest): {
  deviceId: string;
  shouldSetCookie: boolean;
} {
  const existing = getTrialDeviceIdFromRequest(req);
  if (existing) {
    return { deviceId: existing, shouldSetCookie: false };
  }
  return { deviceId: randomUUID(), shouldSetCookie: true };
}

/** Server: Set-Cookie header for trial_device_id (readable by client JS, same as trial page). */
export function buildTrialDeviceIdCookieHeader(
  deviceId: string,
  req: NextRequest,
): string {
  const protocol = req.headers.get("x-forwarded-proto") || "https";
  const secure = protocol === "https";

  return serialize(TRIAL_DEVICE_COOKIE_NAME, deviceId, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: TRIAL_DEVICE_COOKIE_MAX_AGE_SEC,
  });
}
