import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { randomHex } from "@/lib/cryptoUtils";
import { getLocationFromIp } from "@/lib/geoip";
import { getRedirectBaseUrl } from "@/lib/configServer";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { customerHasCompletedOnboarding } from "@/lib/onboarding/customerOnboardingGate";
import { validateEmailDomain } from "@/lib/emailDomainValidator";
import { serverLogger } from "@/lib/serverLogger";
import { appendAuthCookie } from "@/lib/authSession";
import { getServerConfigFromFile } from "@/lib/serverConfigFromFile";
import { OAuth2Client } from "google-auth-library";
import type { Db, ObjectId } from "mongodb";
import {
  readCfCountry,
  countryToRegion,
  regionalEquivalentPath,
} from "@/lib/geo/cloudflare-region";
import { appendRegionCookieHeader } from "@/app/lib/regionUtils";
import { getCanonicalEmail } from "@/lib/emailCanonicalization";

function getUTCTimeString() {
  return new Date().toISOString();
}

/**
 * The Google sign-in flow passes returnUrl as a `/auth/google/complete?returnUrl=<real>`
 * bridge URL (used for the popup→opener postMessage handshake). When we need to send the
 * user through onboarding first, the bridge hop is unnecessary, so unwrap to the real
 * destination to avoid a deeply nested, double-encoded URL.
 */
function unwrapGoogleBridgeReturnUrl(url: string): string {
  try {
    const parsed = new URL(url, "http://placeholder.local");
    if (parsed.pathname === "/auth/google/complete") {
      const inner = parsed.searchParams.get("returnUrl");
      if (inner) return inner;
    }
  } catch {
    /* not a parseable URL - fall through */
  }
  return url;
}

const googleOAuthClient = new OAuth2Client();

// UUID v4 pattern - used to validate anonId before it is used as a DB query filter.
// Rejects arbitrary strings from query params that could be used for enumeration.
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Allowlist of origins that are permitted as the base for session redirect URLs.
// Prevents Host-header injection (x-forwarded-host spoofing) from redirecting
// one-time auth codes to attacker-controlled domains.
let allowedOriginsSet: Set<string> | null = null;
function getAllowedRedirectOrigins() {
  if (!allowedOriginsSet) {
    const fromEnv = process.env.ALLOWED_REDIRECT_ORIGINS;
    if (fromEnv) {
      allowedOriginsSet = new Set(fromEnv.split(",").map((s) => s.trim()));
    } else {
      allowedOriginsSet = new Set([
        "https://pinegen.ai",
        "https://www.pinegen.ai",
        "https://qa.pinegen.ai",
        "http://localhost:3000",
        "http://localhost:3001",
        "http://0.0.0.0:3000",
      ]);
    }
  }
  return allowedOriginsSet;
}

function getGoogleClientId(): string {
  return (
    process.env.GOOGLE_CLIENT_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    getServerConfigFromFile().GOOGLE_CLIENT_ID ||
    ""
  ).trim();
}

// Verify Google JWT token and extract user info
async function verifyGoogleToken(credential: string) {
  try {
    const clientId = getGoogleClientId();
    if (!clientId) {
      throw new Error("Google client ID is not configured");
    }

    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.sub) {
      throw new Error("Google token subject is missing");
    }

    if (!payload.email_verified) {
      throw new Error("Google email is not verified");
    }

    return {
      sub: payload.sub, // Google user ID
      email: payload.email,
      emailVerified: payload.email_verified,
      name: payload.name,
      picture: payload.picture,
      givenName: payload.given_name,
      familyName: payload.family_name,
    };
  } catch (error: any) {
    console.error("Error verifying Google token:", error);
    if (error instanceof Error && error.message.includes("not configured")) {
      throw new Error("Google sign-in is not configured");
    }
    throw new Error("Invalid Google token");
  }
}

/**
 * Fire-and-forget: run background enrichment tasks after the redirect is issued.
 * These are non-critical analytics/enrichment operations that must never block sign-in.
 */
async function runPostLoginBackgroundTasks(opts: {
  db: Db;
  ip: string | null;
  normalizedEmail: string;
  resolvedAnonId: string | undefined;
  insertedId?: ObjectId;
  isNewUser: boolean;
  currentMonth?: string;
  // V1 fix: pass the real request so referral attribution can read cookies
  // (ref_code cookie) and compute the correct device fingerprint for fraud checks.
  request: NextRequest;
}) {
  const {
    db,
    ip,
    normalizedEmail,
    resolvedAnonId,
    insertedId,
    isNewUser,
    currentMonth,
    request,
  } = opts;

  try {
    // Resolve geo location (can take up to 1–3s on slow days)
    const geoLocation = ip ? await getLocationFromIp(ip) : null;

    if (isNewUser && insertedId) {
      // Backfill geo into the new customer record
      if (geoLocation) {
        await db
          .collection("customers")
          .updateOne(
            { _id: insertedId },
            { $addToSet: { locations: geoLocation } },
          )
          .catch(() => { });
      }

      try {
        let isPartnerReferral = false;
        try {
          const { handlePartnerSignupAttributionFromRequest } = await import(
            "@/lib/partnerships/partnerAttribution"
          );
          const partnerResult = await handlePartnerSignupAttributionFromRequest(
            db,
            request,
            normalizedEmail,
            geoLocation?.country || null,
            insertedId,
          );
          if (partnerResult?.recorded || partnerResult?.isPartnerCode) {
            isPartnerReferral = true;
          }
        } catch (partnerErr) {
          try {
            const { serverLogger } = await import("@/lib/serverLogger");
            await serverLogger.error(
              "Google signup: Partnership attribution failed (non-blocking)",
              partnerErr instanceof Error ? partnerErr : new Error(String(partnerErr)),
              { email: normalizedEmail, customerId: insertedId.toString() },
            );
          } catch {
            // Ignore logger failure
          }
        }


        if (!isPartnerReferral) {
          const {
            processReferralSignupAttributionWithRetry,
            processReferralVerificationWithRetry,
          } = await import("@/lib/referral/signupAttribution");
          const { processPendingReferralAttribution } =
            await import("@/lib/referral/pendingAttribution");
          const { maybeDrainPendingAttributionQueue } =
            await import("@/lib/referral/pendingAttributionDrain");
          const { serverLogger } = await import("@/lib/serverLogger");

          const attribution = await processReferralSignupAttributionWithRetry(
            db,
            request,
            insertedId,
            normalizedEmail,
            "hobby",
          );
          if (!attribution.ok) {
            await serverLogger
              .error(
                "Google signup: Referral attribution failed (non-blocking)",
                new Error("referral_signup_attribution_failed"),
                {
                  customerId: insertedId.toString(),
                  queued: attribution.queued ?? false,
                },
              )
              .catch(() => { });
          } else if (attribution.queued) {
            await serverLogger
              .warn("Google signup: Referral attribution queued for retry", {
                customerId: insertedId.toString(),
              })
              .catch(() => { });
          } else if (attribution.skipped) {
            await serverLogger
              .warn("Google signup: Referral attribution skipped", {
                customerId: insertedId.toString(),
              })
              .catch(() => { });
          }

          if (attribution.ok && !attribution.skipped) {
            await processPendingReferralAttribution(db, insertedId).catch(
              () => { },
            );
            maybeDrainPendingAttributionQueue();
            await processReferralVerificationWithRetry(db, insertedId).catch(
              () => { },
            );
          }
        }
      } catch (referralError) {
        try {
          const { serverLogger } = await import("@/lib/serverLogger");
          await serverLogger.error(
            "Google signup: Referral flow failed (non-blocking)",
            referralError instanceof Error
              ? referralError
              : new Error(String(referralError)),
            { customerId: insertedId.toString() },
          );
        } catch {
          // swallow - never let background errors surface
        }
      }


      // Link anonymous chat sessions if any
      if (resolvedAnonId) {
        const anonymousChat = await db
          .collection("supportChats")
          .findOne({ anonId: resolvedAnonId })
          .catch(() => null);
        if (anonymousChat) {
          await db
            .collection("supportChats")
            .updateOne(
              { anonId: resolvedAnonId },
              {
                $set: {
                  email: normalizedEmail,
                  userType: "verified",
                  userId: null,
                  updatedAt: getUTCTimeString(),
                },
                $unset: { anonId: "" },
              },
            )
            .catch(() => { });
        }
      }
    } else {
      // Existing user: backfill geo location
      if (geoLocation) {
        await db
          .collection("customers")
          .updateOne(
            { email: normalizedEmail },
            { $addToSet: { locations: geoLocation } },
          )
          .catch(() => { });
      }
    }

    // Remove IP from userTracking (analytics cleanup - never blocks login)
    if (ip) {
      await db
        .collection("userTracking")
        .deleteOne({ ip })
        .catch(() => { });
    }

    // Update userPackages with lastKnownLocation
    if (geoLocation) {
      await db
        .collection("userPackages")
        .updateOne(
          { email: normalizedEmail },
          {
            $set: {
              lastKnownLocation: geoLocation,
              lastKnownLocationAt: new Date().toISOString(),
            },
          },
          { upsert: false },
        )
        .catch(() => { });
    }
  } catch (error) {
    // Background task failures must never surface to the user
    console.error("Post-login background tasks failed:", error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const queryReturnUrl = request.nextUrl.searchParams.get("returnUrl");
    const queryAnonId = request.nextUrl.searchParams.get("anonId");
    const queryUtmParams: Record<string, string> = {};
    [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "utmSource",
      "utmMedium",
      "utmCampaign",
      "utmTerm",
      "utmContent",
    ].forEach((key) => {
      const value = request.nextUrl.searchParams.get(key);
      if (value) queryUtmParams[key] = value;
    });
    const contentType = request.headers.get("content-type") || "";
    let body: Record<string, unknown>;
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData();
      const credential = formData.get("credential");
      const returnUrl = formData.get("returnUrl");
      const anonId = formData.get("anonId");
      const utm: Record<string, string> = {};
      for (const [k, v] of formData.entries()) {
        if (
          typeof v === "string" &&
          !["credential", "returnUrl", "anonId"].includes(k)
        )
          utm[k] = v;
      }
      body = {
        credential: credential ?? undefined,
        returnUrl: returnUrl ?? undefined,
        anonId: anonId ?? undefined,
        ...utm,
      };
    } else {
      body = await request.json();
    }
    // Read state from cookie if present (used in Safari redirect flow)
    const cookieStateStr = request.cookies.get("google_auth_state")?.value;
    let cookieState: Record<string, string> = {};
    if (cookieStateStr) {
      try {
        const parsed = JSON.parse(decodeURIComponent(cookieStateStr));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          // Keep only string properties to ensure safe access
          for (const [key, value] of Object.entries(parsed)) {
            if (typeof value === "string") {
              cookieState[key] = value;
            }
          }
        }
      } catch (e) {
        console.error("Failed to parse google_auth_state cookie:", e);
      }
    }

    const {
      credential,
      returnUrl: clientReturnUrl,
      anonId,
      state: bodyState,
      ...utmParams
    } = body;

    // V5 fix: validate anonId is a well-formed UUID v4 before using it as a
    // DB query filter. Rejects arbitrary attacker-supplied strings that could
    // be used to enumerate supportChats documents.
    const rawAnonId =
      typeof anonId === "string" && anonId.length > 0
        ? anonId
        : cookieState.anonId || queryAnonId || undefined;

    const resolvedAnonId =
      rawAnonId && UUID_V4_REGEX.test(rawAnonId) ? rawAnonId : undefined;
    const mergedRequestUtmParams = {
      ...queryUtmParams,
      ...cookieState,
      ...(utmParams as Record<string, unknown>),
    };
    const requestedReturnUrl =
      typeof clientReturnUrl === "string" && clientReturnUrl.length > 0
        ? clientReturnUrl
        : (typeof bodyState === "string" ? bodyState : undefined) ||
        cookieState.returnUrl ||
        queryReturnUrl ||
        undefined;

    if (!credential || typeof credential !== "string") {
      return NextResponse.json(
        { error: "Google credential is required" },
        { status: 400 },
      );
    }

    // Verify Google token and extract user info
    const googleUser = await verifyGoogleToken(credential);

    if (!googleUser.email) {
      return NextResponse.json(
        { error: "Email not provided by Google" },
        { status: 400 },
      );
    }

    // Normalize email and get canonical version
    const { canonicalEmail, originalEmail, plusPrefix } = getCanonicalEmail(googleUser.email);
    const normalizedEmail = googleUser.email.toLowerCase().trim();

    // Connect to database
    const { db } = await connectToDatabase();

    // Get UTM parameters from request body (same format as regular signup)
    const rawUtm = mergedRequestUtmParams as Record<string, unknown>;
    const utmPayload: Record<string, string | undefined> = {
      utmSource: (rawUtm.utmSource ?? rawUtm.utm_source) as string | undefined,
      utmMedium: (rawUtm.utmMedium ?? rawUtm.utm_medium) as string | undefined,
      utmCampaign: (rawUtm.utmCampaign ?? rawUtm.utm_campaign) as
        | string
        | undefined,
      utmTerm: (rawUtm.utmTerm ?? rawUtm.utm_term) as string | undefined,
      utmContent: (rawUtm.utmContent ?? rawUtm.utm_content) as
        | string
        | undefined,
    };

    const utmSet: Record<string, string> = {};
    Object.entries(utmPayload).forEach(([k, v]) => {
      if (typeof v === "string" && v.length > 0) utmSet[k] = v;
    });

    // Set utmSource to 'organic' if no UTM parameters provided
    if (Object.keys(utmSet).length === 0) {
      utmSet.utmSource = "organic";
    }

    // V2 fix: only trust IP headers that cannot be spoofed by the client.
    // cf-connecting-ip is injected by Cloudflare and is reliable when behind CF.
    // x-real-ip is set by a trusted reverse proxy (e.g. nginx) and is acceptable.
    // x-forwarded-for is NOT used - it can be freely set by any HTTP client,
    // allowing an attacker to poison IP history and delete other users' tracking records.
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      null;

    // Check if user already exists via canonical email
    let customer = await db.collection("customers").findOne({
      canonicalEmail: canonicalEmail,
    });

    // Fallback check against existing lowercased emails for backwards compatibility
    if (!customer) {
      customer = await db.collection("customers").findOne({
        email: { $in: [normalizedEmail, canonicalEmail] },
      });
    }

    // If not found with exact match, try case-insensitive regex search
    if (!customer) {
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i",
      );
      customer = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }

    // Check if account is deleted
    if (customer && customer.isDeleted === true) {
      return NextResponse.json(
        {
          error:
            "The account associated with this email has been deleted. Please use another account.",
        },
        { status: 403 },
      );
    }

    // Generate session token
    const token = randomHex(32);
    const sessionExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    let redirectPath = "/app";
    let isNewUser = false;
    let insertedId: ObjectId | undefined;
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${now.getMonth() + 1}`;

    if (customer) {
      // Existing user - update session token and profile (geo appended in background)
      // Determine whether the account was previously unverified (e.g. the user
      // Determine whether the account was previously unverified (e.g. the user
      // started email/password signup via a referral link but never clicked the
      // verification email, then returned and chose Google sign-in instead).
      // Google authenticates the address, so we can safely mark it verified now.
      const wasUnverified = customer.isVerified === false;

      const existingUserUpdate: Record<string, unknown> = {
        lastLogin: getUTCTimeString(),
        token: token,
        sessionExpiresAt: sessionExpiresAt,
        googleId: googleUser.sub,
        profilePicture: googleUser.picture || customer.profilePicture,
        profileName:
          googleUser.name ||
          customer.profileName ||
          `${googleUser.givenName || ""} ${googleUser.familyName || ""}`.trim(),
      };

      // Fix 2: mark previously-unverified accounts as verified so the referral
      // verification step below (and any future email-gate checks) work correctly.
      if (wasUnverified) {
        existingUserUpdate.isVerified = true;
        existingUserUpdate.emailVerifiedAt = getUTCTimeString();
      }

      // Update user info (in case profile picture or name changed)

      await db.collection("customers").updateOne(
        { _id: customer._id },
        {
          $set: existingUserUpdate,
          ...(ip && { $addToSet: { ips: ip } }),
        },
      );

      // Onboarding gate is the source of truth (consistent with verify/login):
      // only users who haven't completed onboarding go to /onboarding. Old/legacy
      // accounts that already finished must not be sent back through onboarding.
      if (!customerHasCompletedOnboarding(customer)) {
        redirectPath = "/onboarding";
      } else if (customer.firstLogin) {
        redirectPath = "/pricing";
      }

      if (customer.firstLogin) {
        await db
          .collection("customers")
          .updateOne({ _id: customer._id }, { $set: { firstLogin: false } });
      }

      // Fix 2: if the account was previously unverified (hybrid email→Google flow),
      // run the same referral drain + verification sequence used in verify/route.ts
      // so the referral reward is applied regardless of which auth method completes.
      if (wasUnverified) {
        try {
          const { processPendingReferralAttribution } =
            await import("@/lib/referral/pendingAttribution");
          const { maybeDrainPendingAttributionQueue } =
            await import("@/lib/referral/pendingAttributionDrain");
          const { processReferralVerificationWithRetry } =
            await import("@/lib/referral/signupAttribution");

          // Flush any pending attribution row that was queued during email signup.
          // processPendingReferralAttribution is a no-op if nothing is queued.
          await processPendingReferralAttribution(db, customer._id);
          maybeDrainPendingAttributionQueue();

          // Idempotent: markReferralVerified + enqueueAndProcessSignupReward
          // are both guarded against duplicates, so calling this even when the
          // pending processor already ran is safe and prevents silent skips.
          const verification = await processReferralVerificationWithRetry(
            db,
            customer._id,
          );
          if (!verification.ok) {
            await serverLogger.error(
              "Google login (unverified→verified): referral verification/reward failed (non-blocking)",
              new Error("referral_verification_failed"),
              {
                email: normalizedEmail,
                customerId: String(customer._id),
              },
              request,
            );
          }
        } catch (referralError) {
          await serverLogger.error(
            "Google login (unverified→verified): Referral flow failed (non-blocking)",
            referralError instanceof Error
              ? referralError
              : new Error(String(referralError)),
            { email: normalizedEmail },
            request,
          );
        }
      }
    } else {
      // New user - insert minimal record; geo + userPackages added in background
      isNewUser = true;

      const emailValidation = await validateEmailDomain(normalizedEmail, false);
      if (!emailValidation.isValid) {
        await serverLogger.securityEvent(
          "Google signup attempt with invalid email",
          {
            email: normalizedEmail,
            reason: emailValidation.reason,
            isDisposable: emailValidation.isDisposable,
            validationMethod: emailValidation.validationMethod,
          },
          request,
        );
        const errorMessage =
          emailValidation.reason ||
          "This email address is not valid. Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
        return NextResponse.json({ error: errorMessage }, { status: 400 });
      }

      // Insert new customer (include token/session so /api/auth/user finds them when they hit /app)

      const insertResult = await db.collection("customers").insertOne({
        email: normalizedEmail,
        canonicalEmail,
        submittedEmail: originalEmail,
        plusPrefixes: plusPrefix ? [plusPrefix] : [],
        password: "", // No password for Google users
        isVerified: true, // Google emails are already verified
        googleId: googleUser.sub,
        profilePicture: googleUser.picture || "",
        profileName:
          googleUser.name ||
          `${googleUser.givenName || ""} ${googleUser.familyName || ""}`.trim() ||
          "",
        createdAt: getUTCTimeString(),
        lastLogin: getUTCTimeString(),
        status: "Active",
        ips: ip ? [ip] : [],
        locations: [], // Populated by background task after geo resolves
        package: "hobby",
        firstLogin: false,
        hasSetPassword: false,
        needsOnboarding: true,
        token,
        sessionExpiresAt,
        ...utmSet,
      });

      insertedId = insertResult.insertedId;
      redirectPath = "/onboarding";
    }

    // Ensure userPackages exists (Atomic / Recoverable via idempotent upsert)
    // This runs for all logins, guaranteeing that even if a previous signup attempt
    // crashed midway, the user will still get their default package provisioned.
    const month = `${now.getFullYear()}-${now.getMonth() + 1}`;
    await db.collection("userPackages").updateOne(
      { email: normalizedEmail },
      {
        $setOnInsert: {
          package: "hobby",
          numberOfClicks: 0,
          numberOfThreads: 0,
          numberOfLogins: 0,
          numberOfAICodeGenerations: 0,
          aiCodeGenMonth: month,
          promptInputs: [],
          lastPromptAt: null,
          extraAICodeGenerations: 0,
          lastKnownLocation: null,
        },
      },
      { upsert: true },
    );

    // When user came from login?returnUrl=..., prefer that so they land there after set-session
    const allowedReturnUrl =
      typeof requestedReturnUrl === "string" &&
      isAllowedPostLoginReturnUrl(requestedReturnUrl);
    let safeReturnUrl = allowedReturnUrl
      ? (requestedReturnUrl as string)
      : "";

    // Fix: Force already-registered users (login flow) to /app instead of /pricing
    // to match the email/password login flow behavior.
    const isFirstLogin = isNewUser || (customer && customer.firstLogin);
    if (!isFirstLogin) {
      if (safeReturnUrl.startsWith("/auth/google/complete")) {
        try {
          const parsed = new URL(safeReturnUrl, "http://placeholder.local");
          const inner = parsed.searchParams.get("returnUrl");
          if (inner && (inner === "/pricing" || inner.startsWith("/pricing?"))) {
            parsed.searchParams.set("returnUrl", "/app");
            safeReturnUrl = parsed.pathname + parsed.search + parsed.hash;
          }
        } catch {}
      } else if (safeReturnUrl === "/pricing" || safeReturnUrl.startsWith("/pricing?")) {
        safeReturnUrl = "/app";
      }
    }

    let finalRedirectPath: string;
    if (redirectPath === "/onboarding") {
      // Users who still need onboarding must finish it first, but preserve a
      // safe returnUrl so they continue to their intended destination afterwards.
      // Unwrap the Google "complete" bridge so onboarding carries the real
      // destination (e.g. /pricing) instead of a double-encoded bridge URL.
      const realReturnUrl = safeReturnUrl
        ? unwrapGoogleBridgeReturnUrl(safeReturnUrl)
        : "";
      const isFirstLogin = isNewUser || (customer && customer.firstLogin);
      const fallbackReturnUrl = isFirstLogin ? "/pricing" : "";
      const safeRealReturnUrl =
        realReturnUrl && isAllowedPostLoginReturnUrl(realReturnUrl)
          ? realReturnUrl
          : fallbackReturnUrl;
      finalRedirectPath = safeRealReturnUrl
        ? `/onboarding?returnUrl=${encodeURIComponent(safeRealReturnUrl)}`
        : "/onboarding";
    } else {
      finalRedirectPath = safeReturnUrl || redirectPath;
      if (
        finalRedirectPath.startsWith("/auth/google/complete") &&
        !finalRedirectPath.includes("authResult=")
      ) {
        finalRedirectPath += `${finalRedirectPath.includes("?") ? "&" : "?"}authResult=${isNewUser ? "signup" : "login"}`;
      }
    }

    const cfCountry = readCfCountry(request.headers) || null;
    const region = countryToRegion(cfCountry);
    const regionalPath = regionalEquivalentPath(region, finalRedirectPath);
    if (regionalPath) {
      finalRedirectPath = regionalPath;
    }

    // Store session via one-time code so the client can do a full-page navigation
    // to set-session; the cookie is then set on that response (reliable across browsers).
    const oneTimeCode = randomHex(24);
    const codeExpiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
    await db.collection("one_time_auth").insertOne({
      code: oneTimeCode,
      sessionToken: token,
      redirectPath: finalRedirectPath, // Onboarding-aware; preserves a safe returnUrl through onboarding
      expiresAt: codeExpiresAt,
    });

    // V6 fix: validate the computed redirect base against an explicit allowlist
    // so that a spoofed x-forwarded-host header cannot redirect the one-time
    // auth code to an attacker-controlled domain.
    // getRedirectBaseUrl() normalises the host; we guard the result here.
    const computedBase = getRedirectBaseUrl(request);
    const allowed = getAllowedRedirectOrigins();
    const safeBase = allowed.has(computedBase)
      ? computedBase
      : (allowed.values().next().value as string);
    const setSessionUrl = `${safeBase}/api/set-session?code=${oneTimeCode}`;

    const redirectResponse = NextResponse.redirect(setSessionUrl, {
      status: 302,
    });
    appendAuthCookie(redirectResponse, request, token);
    if (region !== "global") {
      appendRegionCookieHeader(redirectResponse, region);
    }

    // Kick off all non-critical background work AFTER the redirect is ready to return.
    // This runs asynchronously, but we use after() to ensure it completes in serverless environments without blocking the response.
    after(() =>
      runPostLoginBackgroundTasks({
        db,
        ip,
        normalizedEmail,
        resolvedAnonId,
        insertedId,
        isNewUser,
        currentMonth,
        request, // V1 fix: forward real request for referral cookie + fraud fingerprint
      }),
    );

    // Clear temporary Google auth state cookie
    try {
      redirectResponse.cookies.set("google_auth_state", "", {
        path: "/",
        maxAge: 0,
        sameSite: "none",
        secure: true,
      });
    } catch (cookieError) {
      console.error("Error clearing google_auth_state cookie:", cookieError);
    }

    return redirectResponse;
  } catch (error: any) {
    // V8 fix: log full error server-side but return only a generic message
    // to the client - prevents leaking MongoDB internals, file paths, etc.
    console.error("Google authentication error:", error);
    return NextResponse.json(
      { error: "Google authentication failed" },
      { status: 500 },
    );
  }
}
