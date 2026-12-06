import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import bcrypt from 'bcryptjs';
import { verifyAuthFlowToken } from '@/lib/authFlowJwt';
import Joi from 'joi';
import { commonSchemas, validateRequest, ValidationError } from '@/lib/validation';
import { getCanonicalEmail } from '@/lib/emailCanonicalization';

const resetPasswordRequestSchema = Joi.object({
  email: commonSchemas.email,
  newPassword: commonSchemas.password,
  otp: Joi.string().trim().length(6).pattern(/^\d+$/).required(),
  token: commonSchemas.verificationToken,
});

function getSriLankaTime() {
  return new Date().toLocaleString('en-US', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

export async function POST(request: NextRequest) {
  try {
    let payload: {
      email: string;
      newPassword: string;
      otp: string;
      token: string;
    };

    try {
      payload = await validateRequest(resetPasswordRequestSchema, await request.json());
    } catch (error) {
      if (error instanceof ValidationError) {
        return NextResponse.json(
          {
            error: error.message,
            details: error.details.map((detail) => ({
              field: detail.path.join('.'),
              message: detail.message,
            })),
          },
          { status: 400 },
        );
      }
      throw error;
    }

    const { email, newPassword, otp, token } = payload;

    // Normalize email and get canonical version
    const { canonicalEmail } = getCanonicalEmail(email);
    const normalizedEmail = email.toLowerCase().trim();

    const verification = verifyAuthFlowToken(token, 'password_reset');
    if (!verification.valid) {
      const errorCode = 'code' in verification ? verification.code : 'invalid';
      return NextResponse.json(
        {
          error:
            errorCode === 'expired'
              ? 'OTP has expired. Please request a new one.'
              : 'Invalid OTP session. Please request a new one.',
        },
        { status: 400 }
      );
    }
    if (verification.claims.purpose !== 'password_reset') {
      return NextResponse.json(
        { error: 'Invalid OTP session. Please request a new one.' },
        { status: 400 }
      );
    }
    if (verification.claims.email.toLowerCase() !== normalizedEmail) {
      return NextResponse.json(
        { error: 'Invalid OTP session for the provided email.' },
        { status: 400 }
      );
    }
    if (verification.claims.otp !== String(otp).trim()) {
      return NextResponse.json(
        { error: 'Invalid OTP. Please verify your OTP first.' },
        { status: 400 }
      );
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Check if user exists using canonical email match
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
      const emailRegex = new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      user = await db.collection('customers').findOne({ email: emailRegex });
    }
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const isGoogleOnlyAccount =
      !!user.googleId && (!user.password || user.hasSetPassword === false);
    if (isGoogleOnlyAccount) {
      return NextResponse.json(
        {
          error:
            "This account was created with Google. Please continue with Google sign-in.",
          googleAuthRequired: true,
        },
        { status: 409 },
      );
    }

    // Compute customer's canonical email in case the DB record hasn't been migrated yet
    const userCanonical = user ? (user.canonicalEmail || getCanonicalEmail(user.email).canonicalEmail) : null;

    // If user found with different case, normalize their email in database
    if (
      user.email && 
      user.email.toLowerCase() !== normalizedEmail &&
      user.email.toLowerCase() !== userCanonical
    ) {
      await db.collection('customers').updateOne(
        { _id: user._id },
        { $set: { email: normalizedEmail } }
      );
    }



    // Protection against resetting password with an alias instead of the canonical email
    if (
      user && 
      userCanonical === canonicalEmail && 
      user.email !== normalizedEmail
    ) {
      return NextResponse.json(
        { 
          error: `Please reset the password for your primary account: ${user.email}`,
          errorCode: 'USE_CANONICAL',
          canonicalEmail: user.email 
        },
        { status: 401 }
      );
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update user's password and ensure email is lowercase
    const result = await db.collection('customers').updateOne(
      { email: normalizedEmail },
      { 
        $set: { 
          password: hashedPassword,
          email: normalizedEmail,
          updatedAt: getSriLankaTime()
        } 
      }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Failed to update password' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Password reset successfully' },
      { status: 200 }
    );

  } catch (error: any) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 