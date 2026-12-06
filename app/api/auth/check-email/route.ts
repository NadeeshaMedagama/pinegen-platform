import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { validateEmailDomain } from "@/lib/emailDomainValidator";
import { serverLogger } from "@/lib/serverLogger";
import { getCanonicalEmail } from "@/lib/emailCanonicalization";

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  try {
    const { email } = await request.json();

    if (!email) {
      console.error(`[Check Email API] ❌ ERROR: Email not provided`);
      await serverLogger.error("Check email - email not provided", new Error("Email missing"), {}, request);
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // Normalize email and get canonical version
    const { canonicalEmail } = getCanonicalEmail(email);
    const normalizedEmail = email.toLowerCase().trim();
    // Connect to database FIRST
    const dbConnectStart = Date.now();
    const { db } = await connectToDatabase();
    const dbConnectTime = Date.now() - dbConnectStart;

    // STEP 1: Check if email exists in database FIRST
    const dbQueryStart = Date.now();
    
    // Check using canonicalEmail first for strong protection
    let customer = await db.collection("customers").findOne({
      canonicalEmail: canonicalEmail,
    });
    
    // Fallback check against existing lowercased emails for backwards compatibility
    if (!customer) {
      customer = await db.collection("customers").findOne({
        email: { $in: [normalizedEmail, canonicalEmail] },
      });
    }

    // If still not found, try case-insensitive regex search
    if (!customer) {
      const specialChars = ['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\'];
      let escapedEmail = normalizedEmail;
      for (const char of specialChars) {
        escapedEmail = escapedEmail.split(char).join('\\' + char);
      }
      const emailRegex = new RegExp('^' + escapedEmail + '$', 'i');
      customer = await db.collection("customers").findOne({ email: emailRegex });
    }
    
    const dbQueryTime = Date.now() - dbQueryStart;
    
    // Compute customer's canonical email in case the DB record hasn't been migrated yet
    const customerCanonical = customer ? (customer.canonicalEmail || getCanonicalEmail(customer.email).canonicalEmail) : null;

    // Protection against proceeding with an alias instead of the canonical email
    if (
      customer && 
      customerCanonical === canonicalEmail && 
      customer.email !== normalizedEmail
    ) {
      await serverLogger.securityEvent(
        "Check email attempt with alias of existing account",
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
        { status: 409 },
      );
    }

    // If customer found, ensure their email in DB is also lowercase (normalize existing data)
    if (customer && customer.email && customer.email.toLowerCase() !== normalizedEmail) {
      await db.collection("customers").updateOne(
        { _id: customer._id },
        { $set: { email: normalizedEmail } }
      );
      customer.email = normalizedEmail;
    }

    const emailExistsInDB = !!customer;
    // STEP 2: If email exists in DB, allow immediately (no validation needed)
    if (emailExistsInDB) {
      const totalTime = Date.now() - startTime;
      // Check if account is deleted
      if (customer.isDeleted === true) {
        await serverLogger.securityEvent("Check email - deleted account", {
          email: normalizedEmail,
          totalTime: `${totalTime}ms`,
        }, request);
        return NextResponse.json(
          {
            exists: true,
            error:
              "The account associated with this email has been deleted. Please use another account.",
            isDeleted: true,
            needsVerification: false,
          },
          { status: 403 }
        );
      }

      await serverLogger.info("Check email - email exists", {
        email: normalizedEmail,
        isVerified: customer.isVerified,
        totalTime: `${totalTime}ms`,
      }, request);
      return NextResponse.json({
        exists: true,
        isDeleted: false,
        needsVerification: !customer.isVerified,
        isGoogleAuth: !!customer.googleId,
        googleAuthRequired:
          !!customer.googleId &&
          (!customer.password || customer.hasSetPassword === false),
      });
    }

    // STEP 3: Email doesn't exist - validate using domain lists and API
    const validationStart = Date.now();
    const emailValidation = await validateEmailDomain(normalizedEmail, false);
    const validationTime = Date.now() - validationStart;

    // If email is invalid, return error immediately
    if (!emailValidation.isValid) {
      const totalTime = Date.now() - startTime;
      await serverLogger.securityEvent("Check email - validation failed", {
        email: normalizedEmail,
        reason: emailValidation.reason,
        validationMethod: emailValidation.validationMethod,
        isDisposable: emailValidation.isDisposable,
        totalTime: `${totalTime}ms`,
      }, request);
    // Return user-friendly error message
    const errorMessage = emailValidation.reason || "This email address is not valid. Please use a trusted email provider like Gmail, Outlook, or Yahoo.";
    
    return NextResponse.json(
      {
        error: errorMessage,
        emailValidation: {
          isValid: false,
          isDisposable: emailValidation.isDisposable,
          qualityScore: emailValidation.qualityScore,
          validationMethod: emailValidation.validationMethod,
        },
      },
      { status: 400 }
    );
    }

    // Email is valid and doesn't exist - return that it's available for signup
    const totalTime = Date.now() - startTime;
    await serverLogger.info("Check email - email available", {
      email: normalizedEmail,
      validationMethod: emailValidation.validationMethod,
      totalTime: `${totalTime}ms`,
    }, request);
    return NextResponse.json({
      exists: false,
      needsVerification: false,
      isDeleted: false,
    });

  } catch (error: any) {
    const totalTime = Date.now() - startTime;
    console.error(`[Check Email API] ❌ EXCEPTION - Error during email check (${totalTime}ms)`);
    console.error(`[Check Email API] Error:`, error.message);
    console.error(`[Check Email API] Stack:`, error.stack);
    await serverLogger.error("Check email - exception", error, {
      totalTime: `${totalTime}ms`,
    }, request);
    return NextResponse.json(
      { error: "Unable to verify your email address at this time. Please try again in a few moments, or use a trusted email provider like Gmail, Outlook, or Yahoo." },
      { status: 500 }
    );
  }
}
