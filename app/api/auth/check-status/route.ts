import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Normalize email to lowercase for case-insensitive handling
    const normalizedEmail = email.toLowerCase().trim();

    // Connect to database
    const { db } = await connectToDatabase();

    // Find customer using case-insensitive email match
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

    return NextResponse.json({
      success: true,
      status: customer.status,
      hasSetPassword: customer.hasSetPassword
    });

  } catch (error: any) {
    console.error('Check status error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 