import type { NextRequest, NextResponse } from "next/server";
import { parse, serialize } from "cookie";

type AuthCookieOptions = NonNullable<Parameters<typeof serialize>[2]>;

export const AUTH_COOKIE_NAME = "auth_token";
export const AUTH_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getRequestHostname(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host") || "";
  return host.split(":")[0].toLowerCase();
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname === "[::1]"
  );
}

function getCookieDomain(request: NextRequest): string | undefined {
  const hostname = getRequestHostname(request);
  if (!hostname || isLocalHostname(hostname)) return undefined;

  if (hostname === "pinegen.ai" || hostname.endsWith(".pinegen.ai")) {
    return ".pinegen.ai";
  }

  return undefined;
}

function isSecureRequest(request: NextRequest): boolean {
  return (
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl.protocol === "https:"
  );
}

export function getAuthTokenFromRequest(request: NextRequest): string | null {
  const cookieHeader = request.headers.get("cookie") || "";
  const token = parse(cookieHeader)[AUTH_COOKIE_NAME];
  return typeof token === "string" && token.trim() && token !== "undefined"
    ? token
    : null;
}

export function getAuthCookieOptions(request: NextRequest): AuthCookieOptions {
  const domain = getCookieDomain(request);
  const secure = isSecureRequest(request);

  return {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_SESSION_TTL_SECONDS,
    ...(domain ? { domain } : {}),
  };
}

function appendSetCookie(response: NextResponse, value: string): void {
  response.headers.append("Set-Cookie", value);
}

export function appendAuthCookie(
  response: NextResponse,
  request: NextRequest,
  token: string,
): void {
  appendClearAuthCookies(response, request);
  appendSetCookie(
    response,
    serialize(AUTH_COOKIE_NAME, token, getAuthCookieOptions(request)),
  );
}

export function appendClearAuthCookies(
  response: NextResponse,
  request: NextRequest,
): void {
  const secure = isSecureRequest(request);
  const baseClearOptions: AuthCookieOptions = {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  };

  appendSetCookie(response, serialize(AUTH_COOKIE_NAME, "", baseClearOptions));

  const currentDomain = getCookieDomain(request);
  const domainsToClear = new Set<string>();
  if (currentDomain) {
    domainsToClear.add(currentDomain);
    domainsToClear.add(currentDomain.replace(/^\./, ""));
  }
  domainsToClear.add(".pinegen.ai");
  domainsToClear.add("pinegen.ai");

  for (const domain of domainsToClear) {
    appendSetCookie(
      response,
      serialize(AUTH_COOKIE_NAME, "", {
        ...baseClearOptions,
        domain,
      }),
    );
  }
}

export function applyNoStoreHeaders(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}
