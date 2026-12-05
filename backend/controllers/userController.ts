import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import bcrypt from 'bcryptjs';
import { serverLogger } from '@/lib/serverLogger';
import { signAuthFlowToken } from '@/lib/authFlowJwt';

// Helper function to get Sri Lanka time
function getSriLankaTime() {
  const now = new Date();
  // Add 5 hours and 30 minutes for Sri Lanka time (UTC+5:30)
  return new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
}

export const registerUser = async (email: string, password: string) => {
  try {
    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Try to create new customer directly
    try {
      const result = await db.collection('customers').insertOne({
        email,
        password: hashedPassword,
        isVerified: false,
        createdAt: getSriLankaTime(),
        lastLogin: null
      });

      await signAuthFlowToken({
        purpose: 'email_verification',
        userId: result.insertedId.toString(),
        email: email.toLowerCase(),
      });

      return NextResponse.json(
        { 
          message: 'Registration successful. Please check your email for verification.',
          user: {
            email,
            isVerified: false
          }
        },
        { status: 201 }
      );
    } catch (err: any) {
      // Check if error is due to duplicate email
      if (err.code === 11000) {
        return NextResponse.json(
          { error: 'Customer already exists' },
          { status: 409 }
        );
      }
      throw err;
    }

  } catch (error: any) {
    await serverLogger.error(
      'Registration error',
      error instanceof Error ? error : new Error(String(error)),
      { module: 'userController' }
    );
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
};

export const verifyEmail = async (req: NextRequest) => {
  return NextResponse.json(
    { error: 'Deprecated endpoint. Use the verification link sent by email.' },
    { status: 410 }
  );
};

export const checkUserPackage = async (email: string) => {
  try {
    const { db } = await connectToDatabase();
    const customer = await db.collection('customers').findOne({ email });
    return customer?.isPaid && new Date() < new Date(customer.packageEndDate);
  } catch (error) {
    await serverLogger.error(
      'Error checking customer package',
      error instanceof Error ? error : new Error(String(error)),
      { module: 'userController', email }
    );
    return false;
  }
}; 