import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import bcrypt from "bcryptjs";
import { EmailService } from "@/lib/emailService";
import { getLocationFromIp } from "@/lib/geoip";
import { verificationEmailTemplate } from "@/backend/templates/verificationEmail";
import { withValidation } from "@/lib/validation";
import { registerSchema } from "@/lib/validation-schemas";
import { serverLogger } from "@/lib/serverLogger";
import { validateEmailDomain } from "@/lib/emailDomainValidator";
import { signAuthFlowToken } from "@/lib/authFlowJwt";
import { getAuthPublicOrigin } from "@/lib/publicSiteUrl";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { getCanonicalEmail } from "@/lib/emailCanonicalization";

function getUTCTimeString() {
  return new Date().toISOString();
}

// Helper function to link anonymous chat sessions to verified user accounts
async function linkAnonymousChatToUser(db: any, anonId: string, email: string) {
  try {
    // Find any existing anonymous chat sessions for this anonId
    const anonymousChat = await db
      .collection("supportChats")
      .findOne({ anonId });

    if (anonymousChat) {
      // Update the chat session to link it to the verified user
      await db.collection("supportChats").updateOne(
        { anonId },
        {
          $set: {
            email: email,
            userType: "verified",
            userId: null, // Will be set when user logs in
            updatedAt: getUTCTimeString(),
          },
          $unset: { anonId: "" }, // Remove the anonId since user is now verified
        },
      );

      await serverLogger.info("Anonymous chat linked to verified user", {
        anonId,
        email,
        chatId: anonymousChat._id?.toString(),
      });
      return true;
    }
  } catch (error) {
    await serverLogger.error("Error linking anonymous chat to user", error, {
      anonId,
      email,
    });
    // Don't throw error - this is not critical for registration
  }
  return false;
}

async function handleRegister(
  request: NextRequest,
  validatedData: {
    email: string;
    password: string;
    anonId?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
    returnUrl?: string;
  },
) {
  try {
    // Log registration attempt start
    await serverLogger.businessEvent(
      "User registration started",
      {
        email: validatedData.email,
        hasAnonId: !!validatedData.anonId,
        utmSource: validatedData.utmSource || validatedData.utm_source,
      },
      request,
    );

    // Get validated data
    const { email, password, anonId } = validatedData;

    // Normalize email and get canonical version
    const { canonicalEmail, originalEmail, isGmail, plusPrefix } = getCanonicalEmail(email);
    const normalizedEmail = email.toLowerCase();

    // Connect to database
    const dbConnectStart = Date.now();
    const { db } = await connectToDatabase();
    const dbConnectTime = Date.now() - dbConnectStart;

    // STEP 1: Check if email already exists in database FIRST
    const dbQueryStart = Date.now();

    // Check using canonicalEmail first for strong protection
    let existingUser = await db
      .collection("customers")
      .findOne({ canonicalEmail: canonicalEmail });

    // Fallback check against existing lowercased emails for backwards compatibility
    if (!existingUser) {
      existingUser = await db
        .collection("customers")
        .findOne({ email: { $in: [normalizedEmail, canonicalEmail] } });
    }

    // If still not found, try case-insensitive regex search as ultimate fallback
    if (!existingUser) {
      // Escape special regex characters in email
      const specialChars = [
        ".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", "\\",
      ];
      let escapedEmail = normalizedEmail;
      for (const char of specialChars) {
        escapedEmail = escapedEmail.split(char).join("\\" + char);
      }
      const emailRegex = new RegExp("^" + escapedEmail + "$", "i");
      existingUser = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }

    const dbQueryTime = Date.now() - dbQueryStart;
    const emailExistsInDB = !!existingUser;

    // Compute customer's canonical email in case the DB record hasn't been migrated yet
    const existingUserCanonical = existingUser ? (existingUser.canonicalEmail || getCanonicalEmail(existingUser.email).canonicalEmail) : null;

    // Reject immediately if canonical email exists but submitted email differs
    if (existingUser && existingUser.email !== normalizedEmail && existingUserCanonical === canonicalEmail) {
      await serverLogger.securityEvent(
        "Registration attempt with alias of existing account",
        {
          email: normalizedEmail,
          canonicalEmail,
        },
        request,
      );
      return NextResponse.json(
        {
          error: "An account already exists for this email address.",
          errorCode: 'CANONICAL_EXISTS',
          canonicalEmail
        },
        { status: 409 },
      );
    }
    // STEP 2: Validate email using new business logic (domain lists + API if needed)
    // Only validate if email doesn't exist in database
    const validationStart = Date.now();
    const emailValidation = await validateEmailDomain(
      normalizedEmail,
      emailExistsInDB,
    );
    const validationTime = Date.now() - validationStart;
    // If email is invalid, return error immediately
    if (!emailValidation.isValid) {
      await serverLogger.securityEvent(
        "Registration attempt with invalid email",
        {
          email: normalizedEmail,
          reason: emailValidation.reason,
          isDisposable: emailValidation.isDisposable,
          qualityScore: emailValidation.qualityScore,
          validationMethod: emailValidation.validationMethod,
          validationTime: `${validationTime}ms`,
        },
        request,
      );

      // Return user-friendly error message
      const errorMessage =
        emailValidation.reason ||
        "This email address is not valid. Please use a trusted email provider like Gmail, Outlook, or Yahoo.";

      return NextResponse.json(
        {
          error: errorMessage,
          details: [
            {
              field: "email",
              message: errorMessage,
            },
          ],
        },
        { status: 400 },
      );
    }

    // Accept both camelCase (from client) and snake_case (defensive)
    const utmParams: Record<string, string | undefined> = {
      utmSource: validatedData.utmSource ?? validatedData.utm_source,
      utmMedium: validatedData.utmMedium ?? validatedData.utm_medium,
      utmCampaign: validatedData.utmCampaign ?? validatedData.utm_campaign,
      utmTerm: validatedData.utmTerm ?? validatedData.utm_term,
      utmContent: validatedData.utmContent ?? validatedData.utm_content,
    };
    // Only include defined, non-empty values
    const utmSet: Record<string, string> = {};
    Object.entries(utmParams).forEach(([key, value]) => {
      if (typeof value === "string" && value.length > 0) {
        utmSet[key] = value;
      }
    });

    // Set utmSource to 'organic' if no UTM parameters are provided
    if (Object.keys(utmSet).length === 0) {
      utmSet.utmSource = "organic";
    }

    let ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null;

    await serverLogger.info(
      "Registration: IP and location lookup",
      {
        email: normalizedEmail,
        ip,
      },
      request,
    );

    const geoLocation = await getLocationFromIp(ip);

    if (geoLocation) {
      await serverLogger.info(
        "Registration: Location resolved",
        {
          email: normalizedEmail,
          location: geoLocation,
        },
        request,
      );
    }

    // Check if user already exists (we already checked above, but double-check)
    await serverLogger.info(
      "Registration: Checking for existing user",
      {
        email: normalizedEmail,
      },
      request,
    );

    // Use existingUser from validation step above

    // Check if account is deleted
    if (existingUser && existingUser.isDeleted === true) {
      await serverLogger.securityEvent(
        "Registration attempt with deleted account",
        {
          email: normalizedEmail,
          ip,
        },
        request,
      );
      return NextResponse.json(
        {
          error:
            "The account associated with this email has been deleted. Please create a new account with a different email address to continue.",
        },
        { status: 409 },
      );
    }

    if (existingUser) {
      await serverLogger.info(
        "Registration: Existing user found, checking password status",
        {
          email: normalizedEmail,
          hasGoogleId: !!existingUser.googleId,
          hasPassword: !!existingUser.password,
          hasSetPassword: existingUser.hasSetPassword,
        },
        request,
      );

      const isGoogleOnlyAccount =
        !!existingUser.googleId &&
        (!existingUser.password || existingUser.hasSetPassword === false);

      if (isGoogleOnlyAccount) {
        await serverLogger.securityEvent(
          "Registration attempt against Google-auth account",
          {
            email: normalizedEmail,
            ip,
          },
          request,
        );
        return NextResponse.json(
          {
            error:
              "This account was created with Google. Please continue with Google sign-in.",
            googleAuthRequired: true,
          },
          { status: 409 },
        );
      }

      if (!existingUser.password || existingUser.hasSetPassword === false) {
        // Allow them to set a password and complete registration
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Only set UTM parameters if they don't already exist
        const updateFields: any = {
          password: hashedPassword,
          hasSetPassword: true,
          isVerified: true,
          ips: [ip],
        };

        // Only add UTM parameters if they don't already exist
        if (Object.keys(utmSet).length > 0) {
          Object.entries(utmSet).forEach(([key, value]) => {
            if (!existingUser[key]) {
              updateFields[key] = value;
            }
          });
        }

        await db.collection("customers").updateOne(
          { email: normalizedEmail },
          {
            $set: updateFields,
            ...(geoLocation && { $setOnInsert: { locations: [geoLocation] } }),
            ...(geoLocation && { $addToSet: { locations: geoLocation } }),
          },
        );

        // Link any anonymous chat sessions to this account
        if (anonId) {
          const linked = await linkAnonymousChatToUser(
            db,
            anonId,
            normalizedEmail,
          );
          await serverLogger.info(
            "Registration: Anonymous chat linking",
            {
              email: normalizedEmail,
              anonId,
              linked,
            },
            request,
          );
        }

        await serverLogger.businessEvent(
          "User registration completed - password set for existing account",
          {
            email: normalizedEmail,
            ip,
            location: geoLocation,
          },
          request,
        );

        return NextResponse.json(
          { message: "Account activated. You can now log in." },
          { status: 200 },
        );
      } else {
        // User already registered, block duplicate registration
        await serverLogger.securityEvent(
          "Registration attempt with existing verified account",
          {
            email: normalizedEmail,
            ip,
          },
          request,
        );
        return NextResponse.json(
          { error: "User already exists with this email" },
          { status: 409 },
        );
      }
    }

    // For new users, hash password and insert as before
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert new customer with IPs array, package, and UTM parameters using normalized lowercase email
    await serverLogger.info(
      "Registration: Creating new customer record",
      {
        email: normalizedEmail,
        ip,
        location: geoLocation,
        utmParams: utmSet,
      },
      request,
    );

    const result = await db.collection("customers").insertOne({
      email: normalizedEmail,
      canonicalEmail,
      submittedEmail: originalEmail,
      plusPrefixes: plusPrefix ? [plusPrefix] : [],
      password: hashedPassword,
      isVerified: false,
      createdAt: getUTCTimeString(),
      lastLogin: null,
      status: "Active",
      ips: ip ? [ip] : [],
      locations: geoLocation ? [geoLocation] : [],
      package: "hobby",
      firstLogin: true,
      needsOnboarding: true,
      ...utmSet,
    });

    const verificationToken = signAuthFlowToken({
      purpose: "email_verification",
      userId: result.insertedId.toString(),
      email: normalizedEmail,
    });

    await serverLogger.info(
      "Registration: Customer record created",
      {
        email: normalizedEmail,
        customerId: result.insertedId.toString(),
      },
      request,
    );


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
        result.insertedId,
      );
      if (partnerResult?.recorded || partnerResult?.isPartnerCode) {
        isPartnerReferral = true;
      }
    } catch (partnerErr) {
      await serverLogger.error(
        "Registration: Partnership attribution failed (non-blocking)",
        partnerErr instanceof Error ? partnerErr : new Error(String(partnerErr)),
        { email: normalizedEmail, customerId: result.insertedId.toString() },
        request,
      );
    }


    if (!isPartnerReferral) {
      try {
        const { processReferralSignupAttributionWithRetry } =
          await import("@/lib/referral/signupAttribution");
        const attribution = await processReferralSignupAttributionWithRetry(
          db,
          request,
          result.insertedId,
          normalizedEmail,
          "hobby",
        );
        if (!attribution.ok) {
          await serverLogger.error(
            "Registration: Referral attribution failed (non-blocking)",
            new Error("referral_signup_attribution_failed"),
            {
              email: normalizedEmail,
              customerId: result.insertedId.toString(),
              queued: attribution.queued ?? false,
            },
            request,
          );
        } else if (attribution.queued) {
          await serverLogger.warn(
            "Registration: Referral attribution queued for retry",
            {
              email: normalizedEmail,
              customerId: result.insertedId.toString(),
            },
            request,
          );
        } else if (attribution.skipped) {
          await serverLogger.warn(
            "Registration: Referral attribution skipped",
            {
              email: normalizedEmail,
              customerId: result.insertedId.toString(),
            },
            request,
          );
        }
      } catch (referralError) {
        await serverLogger.error(
          "Registration: Referral attribution failed (non-blocking)",
          referralError,
          { email: normalizedEmail },
          request,
        );
      }
    }



    // Create userPackages document for this user if it doesn't exist
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${now.getMonth() + 1}`;
    const existingUserPackage = await db
      .collection("userPackages")
      .findOne({ email: normalizedEmail });
    if (!existingUserPackage) {
      await serverLogger.info(
        "Registration: Creating userPackages record",
        {
          email: normalizedEmail,
        },
        request,
      );

      await db.collection("userPackages").insertOne({
        email: normalizedEmail,
        package: "hobby",
        numberOfClicks: 0,
        numberOfThreads: 0,
        numberOfLogins: 0,
        numberOfAICodeGenerations: 0,
        aiCodeGenMonth: currentMonth,
        promptInputs: [],
        lastPromptAt: null,
        extraAICodeGenerations: 0,
        lastKnownLocation: geoLocation || null,
      });

      await serverLogger.info(
        "Registration: userPackages record created",
        {
          email: normalizedEmail,
        },
        request,
      );
    }

    // After inserting, remove this IP from userTracking if it is not present in any other customer's ips array
    if (ip) {
      const ipInOtherCustomers = await db
        .collection("customers")
        .findOne({ ips: ip });
      if (ipInOtherCustomers) {
        // Also check userTracking and delete if found
        const trackingDoc = await db.collection("userTracking").findOne({ ip });
        if (trackingDoc) {
          await db.collection("userTracking").deleteOne({ ip });
          await serverLogger.info(
            "Registration: Removed IP from userTracking",
            {
              email: normalizedEmail,
              ip,
            },
            request,
          );
        }
      }
    }

    // Link any anonymous chat sessions to this new account
    if (anonId) {
      const linked = await linkAnonymousChatToUser(db, anonId, normalizedEmail);
      await serverLogger.info(
        "Registration: Anonymous chat linking for new user",
        {
          email: normalizedEmail,
          anonId,
          linked,
        },
        request,
      );
    }

    const authOrigin = getAuthPublicOrigin();
    const postVerifyRedirect =
      validatedData.returnUrl &&
        isAllowedPostLoginReturnUrl(validatedData.returnUrl)
        ? validatedData.returnUrl
        : null;
    const verificationLink = postVerifyRedirect
      ? `${authOrigin}/api/auth/verify?token=${verificationToken}&redirect=${encodeURIComponent(postVerifyRedirect)}`
      : `${authOrigin}/api/auth/verify?token=${verificationToken}`;
    console.log(
      "[auth/register] Verification link (token redacted):",
      `${authOrigin}/api/auth/verify?token=***`,
    );
    console.log(
      "[auth/register] Verification link (full, token redacted):",
      `${authOrigin}/api/auth/verify?token=***`,
    );

    // Send verification email asynchronously
    after(async () => {
      try {
        await serverLogger.info("Registration: Sending verification email", {
          email: normalizedEmail,
          verificationToken: verificationToken.substring(0, 8) + "...",
        });

        const emailResult = await EmailService.sendEmail({
          from: "PineGen AI <no-reply@pinegen.ai>",
          to: email,
          subject: "Verify your email address - PineGen AI",
          html: verificationEmailTemplate(verificationLink),
        });

        if (!emailResult.success) {
          throw new Error(
            emailResult.error || "Failed to send verification email",
          );
        }
      } catch (emailError: any) {
        await serverLogger.error(
          "Registration: Failed to send verification email asynchronously",
          emailError,
          {
            email: normalizedEmail,
            customerId: result.insertedId.toString(),
          },
        );
      }
    });

    await serverLogger.businessEvent(
      "User registration completed successfully",
      {
        email: normalizedEmail,
        ip,
        location: geoLocation,
        utmParams: utmSet,
        verificationEmailSent: true,
        customerId: result.insertedId.toString(),
      },
      request,
    );

    return NextResponse.json(
      {
        message:
          "Registration successful. Please check your email for verification.",
        user: {
          email,
          isVerified: false,
        },
      },
      { status: 201 },
    );
  } catch (error: any) {
    await serverLogger.error(
      "Registration: Critical error during registration",
      error,
      {
        email: validatedData?.email,
        errorMessage: error?.message,
        errorStack: error?.stack,
      },
      request,
    );
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const POST = withValidation(registerSchema, handleRegister);
