import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { EmailService } from "@/lib/emailService";
import { verificationEmailTemplate } from "@/backend/templates/verificationEmail";
import { serverLogger } from "@/lib/serverLogger";
import { signAuthFlowToken } from "@/lib/authFlowJwt";
import { getAuthPublicOrigin } from "@/lib/publicSiteUrl";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim();

    // Find customer using case-insensitive email match
    // First try exact match with normalized email (for performance)
    let customer = await db.collection("customers").findOne({
      email: normalizedEmail,
    });

    // If not found with exact match, try case-insensitive regex search
    // This handles cases where email was stored with different capitalization
    if (!customer) {
      const emailRegex = new RegExp(
        `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      );
      customer = await db
        .collection("customers")
        .findOne({ email: emailRegex });
    }

    // If customer found, ensure their email in DB is also lowercase (normalize existing data)
    if (
      customer &&
      customer.email &&
      customer.email.toLowerCase() !== normalizedEmail
    ) {
      // Normalize the email in database to lowercase
      await db
        .collection("customers")
        .updateOne({ _id: customer._id }, { $set: { email: normalizedEmail } });
      customer.email = normalizedEmail;
    }

    if (!customer) {
      return NextResponse.json(
        { error: "No account found with this email address" },
        { status: 404 }
      );
    }

    // Check if already verified
    if (customer.isVerified) {
      return NextResponse.json(
        { error: "Email is already verified" },
        { status: 400 }
      );
    }

    const verificationToken = signAuthFlowToken({
      purpose: "email_verification",
      userId: customer._id.toString(),
      email: normalizedEmail,
    });

    if (!process.env.RESEND_API_KEY) {
      await serverLogger.error(
        "RESEND_API_KEY is not set",
        new Error("Email service configuration error"),
        { route: "resend-verification" },
        request
      );
      throw new Error("Email service configuration error");
    }

    // Always use canonical production domain for verification links.
    const authOrigin = getAuthPublicOrigin();
    const verificationLink = `${authOrigin}/api/auth/verify?token=${verificationToken}`;
    console.log(
      "[auth/resend-verification] verification link (token redacted):",
      `${authOrigin}/api/auth/verify?token=***`,
    );
    const htmlContent = verificationEmailTemplate(verificationLink);

    after(async () => {
      try {
        const result = await EmailService.sendEmail({
          from: "PineGen AI <no-reply@pinegen.ai>",
          to: email,
          subject: "Verify your email address - PineGen AI",
          html: htmlContent,
        });

        if (!result.success) {
          throw new Error(result.error || "Failed to send email");
        }
      } catch (emailError: any) {
        await serverLogger.error(
          "Resend API Error",
          emailError,
          {
            code: emailError.code || emailError.statusCode,
            details: emailError.response?.body,
          },
          request
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: "Verification email sent successfully",
    });
  } catch (error: any) {
    await serverLogger.error(
      "Failed to resend verification email",
      error instanceof Error ? error : new Error(String(error)),
      {},
      request
    );
    return NextResponse.json(
      { error: error.message || "Failed to resend verification email" },
      { status: 500 }
    );
  }
}
