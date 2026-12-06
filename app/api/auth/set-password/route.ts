import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import bcrypt from 'bcryptjs';
import { getLocationFromIp } from '@/lib/geoip';
import Joi from 'joi';
import { commonSchemas, validateRequest, ValidationError } from '@/lib/validation';

const setPasswordRequestSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
});

// Helper function to get Sri Lanka time
function getSriLankaTime() {
  const now = new Date();
  // Add 5 hours and 30 minutes for Sri Lanka time (UTC+5:30)
  return new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
}

export async function POST(request: NextRequest) {
  try {
    let payload: { email: string; password: string };
    try {
      payload = await validateRequest(setPasswordRequestSchema, await request.json());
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

    const { email, password } = payload;

    // Normalize email to lowercase for case-insensitive handling
    const normalizedEmail = email.toLowerCase().trim();

     // Get current IP
     let ip =
     request.headers.get('cf-connecting-ip') ||
     request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
     request.headers.get('x-real-ip') ||
     null;
     const geoLocation = await getLocationFromIp(ip);

    // Connect to database
    const { db } = await connectToDatabase();

    // Check if user exists using case-insensitive email match
    let customer = await db.collection('customers').findOne({ email: normalizedEmail });
    
    // If not found with exact match, try case-insensitive regex search
    if (!customer) {
      const emailRegex = new RegExp(`^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      customer = await db.collection('customers').findOne({ email: emailRegex });
    }
    
    // If customer found with different case, normalize their email in database
    if (customer && customer.email && customer.email.toLowerCase() !== normalizedEmail) {
      await db.collection('customers').updateOne(
        { _id: customer._id },
        { $set: { email: normalizedEmail } }
      );
    }
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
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

    // Check for associated payment in payments collection using normalized email
    const paymentRecord = await db.collection('payments').findOne({ 
      email: normalizedEmail, 
      processed: false 
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update fields to set
    const updateFields: any = { 
      password: hashedPassword,
      hasSetPassword: true,
      updatedAt: getSriLankaTime(),
      status: 'Active',
      isVerified: true,
      ips: [ip] 
    };
    if (geoLocation) {
      updateFields.locations = [geoLocation];
    }

    // Remove this IP from userTracking if it exists
    if (ip) {
      await db.collection('userTracking').deleteOne({ ip });
    }

    // If payment record exists, add payment details to customer record
    if (paymentRecord) {
      Object.assign(updateFields, {
        amount: paymentRecord.amount,
        currency: paymentRecord.currency,
        paidAt: paymentRecord.paidAt
      });
    }

    // Update customer with password and set to Active, ensuring email is lowercase
    const result = await db.collection('customers').updateOne(
      { email: normalizedEmail },
      { $set: { ...updateFields, email: normalizedEmail } }
    );

    // Update userPackages with lastKnownLocation (if exists) using normalized email
    if (geoLocation) {
      await db.collection('userPackages').updateOne(
        { email: normalizedEmail },
        { $set: { lastKnownLocation: geoLocation, lastKnownLocationAt: new Date().toISOString(), email: normalizedEmail } },
        { upsert: false }
      );
    }

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { error: 'Failed to set password' },
        { status: 500 }
      );
    }

    // Mark payment record as processed
    if (paymentRecord) {
      await db.collection('payments').updateOne(
        { _id: paymentRecord._id },
        { $set: { processed: true } }
      );
    }

    return NextResponse.json(
      { message: 'Account activated successfully' },
      { status: 200 }
    );

  } catch (error: any) {
    console.error('Set password error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 