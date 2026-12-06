import { NextRequest, NextResponse } from "next/server";
import { serialize } from "cookie";
import { connectToDatabase } from "@/lib/mongodb";
import { randomHex } from "@/lib/cryptoUtils";
import { getLocationFromIp } from "@/lib/geoip";
import { serverLogger } from "@/lib/serverLogger";
import { getAuthPublicOrigin } from "@/lib/publicSiteUrl";
import { verifyAuthFlowToken, signAuthFlowToken } from "@/lib/authFlowJwt";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { customerHasCompletedOnboarding } from "@/lib/onboarding/customerOnboardingGate";
import { ObjectId } from "mongodb";
import { appendAuthCookie } from "@/lib/authSession";
import { readCfCountry, countryToRegion, regionalEquivalentPath } from "@/lib/geo/cloudflare-region";
import { appendRegionCookieHeader } from "@/app/lib/regionUtils";

const VERIFICATION_LINK_EXPIRED = "Verification link has expired";
const INVALID_OR_EXPIRED = "Invalid or expired verification link";
const VERIFICATION_FAILED = "Verification failed";

const isProd = process.env.NODE_ENV === "production";

/**
 * Redirect to production URL and force the Location header.
 * Root cause of 0.0.0.0 in redirects: when the request hits the app (e.g. via proxy/Docker),
 * NextResponse.redirect(url) can end up with Location resolved from request.url (0.0.0.0:3000).
 * Setting Location explicitly guarantees the browser goes to https://www.pinegen.ai.
 */
/**
 * Safe post-verify redirect: new signups go to /onboarding (returnUrl preserved
 * for after onboarding); already-onboarded users go to a safe returnUrl, else /app.
 */
function resolvePostVerifyRedirectPath(
  redirectParam: string | null,
  hasCompletedOnboarding: boolean,
  isFirstLogin: boolean,
): string {
  const trimmed = redirectParam?.trim() ?? "";
  const safeReturnUrl =
    trimmed && isAllowedPostLoginReturnUrl(trimmed) ? trimmed : "";

  if (trimmed && !safeReturnUrl) {
    void serverLogger.warn("auth/verify rejected unsafe redirect param", {
      redirectParam: trimmed,
    });
  }

  if (!hasCompletedOnboarding) {
    const fallback = isFirstLogin ? "/pricing" : "";
    const chosenReturn = safeReturnUrl || fallback;
    return chosenReturn
      ? `/onboarding?returnUrl=${encodeURIComponent(chosenReturn)}`
      : "/onboarding";
  }

  return safeReturnUrl || (isFirstLogin ? "/pricing" : "/app");
}

function redirectToProduction(
  pathWithQuery: string,
  status = 302,
): NextResponse {
  const path = pathWithQuery.startsWith("/")
    ? pathWithQuery
    : `/${pathWithQuery}`;
  const origin = isProd ? getAuthPublicOrigin() : "http://localhost:3000";
  const absoluteUrl = new URL(path, `${origin}/`).toString();
  const res = NextResponse.redirect(absoluteUrl, status);
  res.headers.set("Location", absoluteUrl);
  return res;
}

function getUTCTimeString() {
  return new Date().toISOString();
}

function buildAuthCookieHeader(
  request: NextRequest,
  sessionToken: string,
): string[] {
  const protocol = request.headers.get("x-forwarded-proto") || "https";
  const secure = isProd ? protocol === "https" : false;

  const clearHostCookie = serialize("auth_token", "", {
    httpOnly: false,
    secure: false,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });

  const cookieString = serialize("auth_token", sessionToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    ...(isProd && {
      domain: ".pinegen.ai",
    }),
  });
  return [clearHostCookie, cookieString];
}

export async function GET(request: NextRequest) {
  try {
    const token = (request.nextUrl.searchParams.get("token") || "").trim();

    if (!token) {
      return redirectToProduction("/login?error=Invalid verification link");
    }

    const verificationResult = verifyAuthFlowToken(token, "email_verification");
    if (!verificationResult.valid) {
      const errorCode =
        "code" in verificationResult ? verificationResult.code : "invalid";
      const errorMessage =
        errorCode === "expired"
          ? VERIFICATION_LINK_EXPIRED
          : INVALID_OR_EXPIRED;
      return redirectToProduction(
        `/signup/success?error=${encodeURIComponent(errorMessage)}`,
      );
    }

    const { claims } = verificationResult;
    if (claims.purpose !== "email_verification") {
      return redirectToProduction(
        `/signup/success?error=${encodeURIComponent(INVALID_OR_EXPIRED)}`,
      );
    }
    const { db } = await connectToDatabase();

    if (!ObjectId.isValid(claims.userId)) {
      return redirectToProduction(
        `/signup/success?error=${encodeURIComponent(INVALID_OR_EXPIRED)}`,
      );
    }

    const customer = await db.collection("customers").findOne({
      _id: new ObjectId(claims.userId),
    });

    if (!customer) {
      return redirectToProduction(
        `/signup/success?error=${encodeURIComponent(INVALID_OR_EXPIRED)}`,
      );
    }

    if (customer.isDeleted === true) {
      return redirectToProduction("/login?error=Account unavailable");
    }

    const sessionToken = randomHex(32);
    const sessionExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    let ip: string | null =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null;
    const geoLocation = ip ? await getLocationFromIp(ip) : null;

    const normalizedEmail = (customer.email || "").toLowerCase();
    if (normalizedEmail !== claims.email.toLowerCase()) {
      return redirectToProduction(
        `/signup/success?error=${encodeURIComponent(INVALID_OR_EXPIRED)}`,
      );
    }

    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const baseRedirectPath = resolvePostVerifyRedirectPath(
      redirectParam,
      customerHasCompletedOnboarding(customer as Record<string, unknown>),
      !!customer.firstLogin,
    );
    const cfCountry = readCfCountry(request.headers) || customer.locations?.[0]?.countryCode || null;
    const region = countryToRegion(cfCountry);
    const regionalDest = regionalEquivalentPath(region, baseRedirectPath);
    const redirectPath = regionalDest || baseRedirectPath;

    await db.collection("customers").updateOne(
      { _id: customer._id },
      {
        $set: {
          isVerified: true,
          emailVerifiedAt: getUTCTimeString(),
          lastLogin: getUTCTimeString(),
          token: sessionToken,
          sessionExpiresAt,
          ...(customer.firstLogin ? { firstLogin: false } : {}),
          updatedAt: getUTCTimeString(),
        },
        ...(ip ? { $addToSet: { ips: ip } } : {}),
        ...(geoLocation ? { $addToSet: { locations: geoLocation } } : {}),
      },
    );

    try {
      const { processPendingReferralAttribution } =
        await import("@/lib/referral/pendingAttribution");
      const { maybeDrainPendingAttributionQueue } =
        await import("@/lib/referral/pendingAttributionDrain");
      const { processReferralVerificationWithRetry } =
        await import("@/lib/referral/signupAttribution");

      // Drain any pending attribution row first.  processPendingReferralAttribution
      // will be a no-op (returns false) if there is nothing queued.
      await processPendingReferralAttribution(db, customer._id);
      maybeDrainPendingAttributionQueue();

      // Always run verification - markReferralVerified + enqueueAndProcessSignupReward
      // are both idempotent (hasRewardTrigger prevents duplicate reward application),
      // so calling this even when the pending processor already completed is safe and
      // ensures rewards are never silently skipped due to an internal drain error.
      const verification = await processReferralVerificationWithRetry(
        db,
        customer._id,
      );
      if (!verification.ok) {
        await serverLogger.error(
          "Email verify: referral verification/reward failed (non-blocking)",
          new Error("referral_verification_failed"),
          { email: normalizedEmail, customerId: String(customer._id) },
          request,
        );
      }
    } catch (referralError) {
      await serverLogger.error(
        "Referral verification reward failed (non-blocking)",
        referralError as Error,
        { email: normalizedEmail },
        request,
      );
    }

    await serverLogger.businessEvent(
      "Email verification and auto-login successful",
      { email: normalizedEmail, redirectPath },
      request,
    );

    const origin = isProd ? getAuthPublicOrigin() : "http://localhost:3000";
    const destinationPath = redirectPath || "/app";
    const finalPath = destinationPath.startsWith("/") ? destinationPath : `/${destinationPath}`;

    // For brand-new signups (firstLogin), pass through /signup/verified so the
    // client can fire sign_up analytics only after this server has confirmed the
    // token is valid. Returning users skip straight to their destination.
    let redirectUrl = new URL(finalPath, `${origin}/`).toString();
    
    if (customer.firstLogin) {
      const trackingToken = signAuthFlowToken({
        purpose: "analytics_track",
        email: normalizedEmail,
        jti: randomHex(16),
      });
      redirectUrl = new URL(`/signup/verified?destination=${encodeURIComponent(finalPath)}&t=${trackingToken}`, `${origin}/`).toString();
    }

    const res = NextResponse.redirect(redirectUrl, 302);
    res.headers.set("Location", redirectUrl);
    appendAuthCookie(res, request, sessionToken);
    if (region !== "global") {
      appendRegionCookieHeader(res, region);
    }
    return res;
  } catch (error: unknown) {
    await serverLogger.error("Verification error", error as Error, {}, request);
    return redirectToProduction(
      `/login?error=${encodeURIComponent(VERIFICATION_FAILED)}`,
    );
  }
}

export async function POST(req: NextRequest) {
  return NextResponse.json(
    { error: "Method not supported. Use the verification link." },
    { status: 405 },
  );
}
