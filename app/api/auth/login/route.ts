import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { randomHex } from "@/lib/cryptoUtils";
import { getLocationFromIp } from "@/lib/geoip";
import { serverLogger } from "@/lib/serverLogger";
import { withValidation } from "@/lib/validation";
import { loginSchema } from "@/lib/validation-schemas";
import { customerHasCompletedOnboarding } from "@/lib/onboarding/customerOnboardingGate";
import { appendAuthCookie } from "@/lib/authSession";
import { readCfCountry, countryToRegion, regionalEquivalentPath } from "@/lib/geo/cloudflare-region";
import { appendRegionCookieHeader } from "@/app/lib/regionUtils";
import { getCanonicalEmail } from "@/lib/emailCanonicalization";

// Helper function to get Sri Lanka time
// function getSriLankaTime() {
//   const now = new Date();
//   // Add 5 hours and 30 minutes for Sri Lanka time (UTC+5:30)
//   return new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
// }

function getUTCTimeString() {
  return new Date().toISOString();
}

async function handleLogin(
  request: NextRequest,
  validatedData: { email: string; password: string }
) {
  try {
    const { email, password } = validatedData;

    // Normalize email and get canonical version
    const { canonicalEmail, originalEmail } = getCanonicalEmail(email);
    const normalizedEmail = email.toLowerCase().trim();

    // Log login attempt start
    await serverLogger.businessEvent("User login attempt started", {
      email: normalizedEmail,
      hasVerificationToken: false,
    }, request);

    // Connect to database
    const { db } = await connectToDatabase();

    // Find customer using canonicalEmail first for strong protection
    let customer = await db
      .collection("customers")
      .findOne({ canonicalEmail: canonicalEmail });

    // Fallback check against existing lowercased emails for backwards compatibility
    if (!customer) {
      customer = await db
        .collection("customers")
        .findOne({ email: { $in: [normalizedEmail, canonicalEmail] } });
    }

    // If still not found, try case-insensitive regex search as ultimate fallback
    if (!customer) {
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
      customer = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }

    // Compute customer's canonical email in case the DB record hasn't been migrated yet
    const customerCanonical = customer ? (customer.canonicalEmail || getCanonicalEmail(customer.email).canonicalEmail) : null;

    // If customer found, ensure their email in DB is also lowercase (normalize existing data)
    if (
      customer &&
      customer.email &&
      customer.email.toLowerCase() !== normalizedEmail &&
      customer.email.toLowerCase() !== customerCanonical
    ) {
      // Normalize the email in database to lowercase
      await db
        .collection("customers")
        .updateOne({ _id: customer._id }, { $set: { email: normalizedEmail } });
      customer.email = normalizedEmail;
    }

    if (!customer) {
      await serverLogger.securityEvent(
        "Login attempt with non-existent email",
        { email: normalizedEmail },
        request
      );
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }



    // Protection against logging in with an alias instead of the canonical email
    if (
      customer && 
      customerCanonical === canonicalEmail && 
      customer.email !== normalizedEmail
    ) {
        await serverLogger.securityEvent(
          "Login attempt with alias of existing account",
          {
            email: normalizedEmail,
            canonicalEmail,
          },
          request,
        );
        return NextResponse.json(
          { 
            error: `Please log in using your primary account: ${customer.email}`,
            errorCode: 'USE_CANONICAL',
            canonicalEmail: customer.email 
          },
          { status: 401 },
        );
    }

    // Check if account is deleted
    if (customer.isDeleted === true) {
      return NextResponse.json(
        {
          error:
            "The account associated with this email has been deleted. Please use another account.",
        },
        { status: 403 }
      );
    }

    const isGoogleOnlyAccount =
      !!customer.googleId &&
      (!customer.password || customer.hasSetPassword === false);
    if (isGoogleOnlyAccount) {
      return NextResponse.json(
        {
          error:
            "This account was created with Google. Please continue with Google sign-in.",
          googleAuthRequired: true,
        },
        { status: 409 }
      );
    }

    // Check password
    const isMatch = await bcrypt.compare(password, customer.password);

    if (!isMatch) {
      await serverLogger.securityEvent(
        "Login attempt with incorrect password",
        { email: normalizedEmail },
        request
      );
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Block login for unverified users (verification link will auto-login after verification)
    if (!customer.isVerified) {
      await serverLogger.securityEvent(
        "Login attempt with unverified email",
        { email: normalizedEmail },
        request
      );
      return NextResponse.json(
        {
          error:
            "Please verify your email before logging in. Check your inbox for a verification link.",
        },
        { status: 403 }
      );
    }

    // Get current IP
    let ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null;

    await serverLogger.info("Login: Password verified, generating session", {
      email: normalizedEmail,
      ip,
      isVerificationLogin: false,
    }, request);

    // Generate session token
    const token = randomHex(32);

    // Resolve location (non-blocking if fails)
    const geoLocation = await getLocationFromIp(ip);

    if (geoLocation) {
      await serverLogger.info("Login: Location resolved", {
        email: normalizedEmail,
        location: geoLocation,
      }, request);
    }

    // Calculate session expiration (7 days from now)
    const sessionExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    await serverLogger.info("Login: Regular login - updating session", {
      email: normalizedEmail,
      ip,
    }, request);

    // Regular login - update last login, session token, and add IP to ips array
    await db.collection("customers").updateOne(
      { _id: customer._id },
      {
        $set: {
          lastLogin: getUTCTimeString(),
          token: token,
          sessionExpiresAt: sessionExpiresAt,
        },
        ...(ip && { $addToSet: { ips: ip } }),
        ...(geoLocation && { $addToSet: { locations: geoLocation } }),
      }
    );

    // Update userPackages with lastKnownLocation (if exists)
    if (geoLocation) {
      await db.collection("userPackages").updateOne(
        { email: normalizedEmail },
        {
          $set: {
            lastKnownLocation: geoLocation,
            lastKnownLocationAt: new Date().toISOString(),
          },
        },
        { upsert: false }
      );

      await serverLogger.info("Login: Updated userPackages location", {
        email: normalizedEmail,
        location: geoLocation,
      }, request);
    }

    // Remove this IP from userTracking if it exists
    if (ip) {
      const deleted = await db.collection("userTracking").deleteOne({ ip });
      if (deleted.deletedCount > 0) {
        await serverLogger.info("Login: Removed IP from userTracking", {
          email: normalizedEmail,
          ip,
        }, request);
      }
    }

    // Onboarding gate is the source of truth (consistent with verify/Google):
    // only users who haven't completed onboarding go to /onboarding. firstLogin
    // alone is unreliable for old/legacy accounts that never cleared the flag.
    let redirectPath = "/app";
    if (!customerHasCompletedOnboarding(customer)) {
      redirectPath = customer.firstLogin ? "/onboarding?returnUrl=/pricing" : "/onboarding";

      await serverLogger.info("Login: Onboarding incomplete - redirecting to onboarding", {
        email: normalizedEmail,
      }, request);
    } else if (customer.firstLogin) {
      redirectPath = "/pricing";
    }

    if (customer.firstLogin) {
      await db
        .collection("customers")
        .updateOne({ _id: customer._id }, { $set: { firstLogin: false } });
    }

    const cfCountry = readCfCountry(request.headers) || geoLocation?.countryCode || null;
    const region = countryToRegion(cfCountry);
    const regionalPath = regionalEquivalentPath(region, redirectPath);
    if (regionalPath) {
      redirectPath = regionalPath;
    }

    const response = NextResponse.json({
      success: true,
      redirect: redirectPath,
    });
    appendAuthCookie(response, request, token);
    if (region !== "global") {
      appendRegionCookieHeader(response, region);
    }

    await serverLogger.businessEvent(
      "User login successful",
      { email: normalizedEmail, redirectPath },
      request
    );
    return response;
  } catch (error: any) {
    await serverLogger.error("Login error", error, {}, request);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}

export const POST = withValidation(loginSchema, handleLogin);
