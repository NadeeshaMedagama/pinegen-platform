import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { EmailService } from "@/lib/emailService";
import { otpEmailTemplate } from "@/backend/templates/otpEmail";
import { randomInt } from "@/lib/cryptoUtils";
import { withValidationAndFlow } from "@/lib/routeFlowMiddleware";
import { forgotPasswordSchema } from "@/lib/validation-schemas";
import { signAuthFlowToken } from "@/lib/authFlowJwt";
import {
  logStep,
} from "@/lib/flowLogger";
import { getCanonicalEmail } from "@/lib/emailCanonicalization";

async function sendPasswordResetEmail(
  email: string,
  otp: string,
  flowId: string
) {
  logStep(
    flowId,
    "EMAIL",
    `Preparing to send password reset email to ${email}`,
    "pending"
  );

  if (!process.env.RESEND_API_KEY) {
    logStep(flowId, "ERROR", "RESEND_API_KEY is not set", "failure");
    throw new Error("Email service is not configured. Please contact support.");
  }

  const htmlContent = otpEmailTemplate(otp, email);
  logStep(flowId, "EMAIL", "Password reset email template generated", "success");

  try {
    logStep(flowId, "EMAIL", "Sending email via Resend API", "pending");
    const result = await EmailService.sendEmail({
      from: "PineGen AI <no-reply@pinegen.ai>",
      to: email,
      subject: "Password Reset OTP - PineGen AI",
      html: htmlContent,
    });

    if (result.success) {
      logStep(flowId, "EMAIL", "Password reset email sent successfully", "success", {
        messageId: result.messageId,
        to: email,
      });
      return true;
    } else {
      throw new Error(result.error || "Failed to send password reset email");
    }
  } catch (emailError: any) {
    logStep(
      flowId,
      "EMAIL",
      `Failed to send password reset email: ${emailError.message}`,
      "failure",
      {
        errorCode: emailError.code || emailError.statusCode,
        errorDetails: emailError.response?.body || emailError.details,
      },
      emailError
    );
    throw emailError;
  }
}

async function handleForgotPassword(
  request: NextRequest,
  validatedData: { email: string },
  flowId: string
) {
  try {
    const { email } = validatedData;
    logStep(flowId, "FUNCTION", "handleForgotPassword started", "pending", {
      email,
    });

    // Normalize email and get canonical version
    logStep(flowId, "VALIDATION", "Normalizing email address", "pending");
    const { canonicalEmail } = getCanonicalEmail(email);
    const normalizedEmail = email.toLowerCase().trim();
    logStep(flowId, "VALIDATION", "Email normalized", "success", {
      normalizedEmail,
    });

    // Connect to database
    logStep(flowId, "DATABASE", "Connecting to database", "pending");
    const { db } = await connectToDatabase();
    logStep(flowId, "DATABASE", "Database connection established", "success");

    // Check if user exists using canonical email match
    logStep(flowId, "DATABASE", "Searching for user by email", "pending", {
      email: normalizedEmail,
    });
    
    // Find customer using canonicalEmail first for strong protection
    let user = await db
      .collection("customers")
      .findOne({ canonicalEmail: canonicalEmail });

    // Fallback check against existing lowercased emails for backwards compatibility
    if (!user) {
      user = await db
        .collection("customers")
        .findOne({ email: { $in: [normalizedEmail, canonicalEmail] } });
    }

    // If still not found, try case-insensitive regex search as ultimate fallback
    if (!user) {
      logStep(
        flowId,
        "DATABASE",
        "User not found with exact match, trying case-insensitive search",
        "pending"
      );
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
      user = await db.collection("customers").findOne({ email: emailRegex });
    }

    // Compute customer's canonical email in case the DB record hasn't been migrated yet
    const userCanonical = user ? (user.canonicalEmail || getCanonicalEmail(user.email).canonicalEmail) : null;

    // If user found with different case, normalize their email in database
    if (
      user && 
      user.email && 
      user.email.toLowerCase() !== normalizedEmail &&
      user.email.toLowerCase() !== userCanonical
    ) {
      logStep(
        flowId,
        "DATABASE",
        "Normalizing user email in database",
        "pending"
      );
      await db
        .collection("customers")
        .updateOne({ _id: user._id }, { $set: { email: normalizedEmail } });
      logStep(
        flowId,
        "DATABASE",
        "User email normalized in database",
        "success"
      );
    }

    if (!user) {
      logStep(flowId, "DATABASE", "User not found in database", "failure", {
        email: normalizedEmail,
      });
      return NextResponse.json(
        { error: "No account found with this email address" },
        { status: 404 }
      );
    }



    // Protection against resetting password with an alias instead of the canonical email
    if (
      user && 
      userCanonical === canonicalEmail && 
      user.email !== normalizedEmail
    ) {
      logStep(flowId, "DATABASE", "Attempt to reset password via alias", "failure", {
        email: normalizedEmail,
        canonicalEmail: user.email,
      });
      return NextResponse.json(
        { 
          error: `Please reset the password for your primary account: ${user.email}`,
          errorCode: 'USE_CANONICAL',
          canonicalEmail: user.email 
        },
        { status: 401 }
      );
    }

    logStep(flowId, "DATABASE", "User found in database", "success", {
      userId: user._id,
    });

    const isGoogleOnlyAccount =
      !!user.googleId && (!user.password || user.hasSetPassword === false);
    if (isGoogleOnlyAccount) {
      logStep(
        flowId,
        "VALIDATION",
        "Google-auth account cannot use password reset flow",
        "failure",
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

    logStep(flowId, "SERVICE", "Generating password reset OTP", "pending");
    const otp = randomInt(100000, 1000000).toString();
    logStep(flowId, "SERVICE", "Password reset OTP generated", "success");

    logStep(flowId, "SERVICE", "Generating password reset JWT", "pending");
    const resetToken = signAuthFlowToken({
      purpose: "password_reset",
      email: normalizedEmail,
      otp,
    });
    logStep(flowId, "SERVICE", "Password reset JWT generated", "success");

    // Send OTP via email asynchronously
    after(async () => {
      try {
        await sendPasswordResetEmail(email, otp, flowId);
      } catch (emailError) {
        logStep(
          flowId,
          "ERROR",
          "Failed to send password reset email asynchronously",
          "failure",
          undefined,
          emailError
        );
      }
    });

    logStep(
      flowId,
      "FUNCTION",
      "handleForgotPassword completed successfully",
      "success"
    );
    return NextResponse.json(
      { message: "OTP sent successfully", resetToken },
      { status: 200 }
    );
  } catch (error: any) {
    logStep(
      flowId,
      "ERROR",
      "Forgot password error occurred",
      "failure",
      {
        errorMessage: error?.message,
        errorName: error?.name,
        errorStack: error?.stack,
      },
      error
    );

    // Provide more specific error messages
    let errorMessage = "Internal server error";
    let statusCode = 500;

    if (
      error?.message?.includes("database") ||
      error?.message?.includes("connection")
    ) {
      errorMessage = "Database connection error. Please try again later.";
    } else if (
      error?.message?.includes("email") ||
      error?.message?.includes("Resend") ||
      error?.message?.includes("RESEND")
    ) {
      errorMessage =
        "Failed to send email. Please check your email service configuration.";
    } else if (error?.message) {
      errorMessage = error.message;
    }

    return NextResponse.json({ error: errorMessage }, { status: statusCode });
  }
}

export const POST = withValidationAndFlow(
  forgotPasswordSchema,
  handleForgotPassword
);
