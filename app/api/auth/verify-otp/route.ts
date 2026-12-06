import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthFlowToken } from '@/lib/authFlowJwt';

export async function POST(request: NextRequest) {
  try {
    const { email, otp, token } = await request.json();

    if (!email || !otp || !token) {
      return NextResponse.json(
        { error: 'Email, OTP, and token are required' },
        { status: 400 }
      );
    }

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
        { error: 'Invalid OTP session for this email address.' },
        { status: 400 }
      );
    }
    if (verification.claims.otp !== String(otp).trim()) {
      return NextResponse.json(
        { error: 'Invalid OTP. Please check and try again.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: 'OTP verified successfully' },
      { status: 200 }
    );

  } catch (error: any) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 