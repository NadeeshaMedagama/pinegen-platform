import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    // Get IP from headers
    let ip =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      null;

    const { email } = await request.json();
    if (!ip) return NextResponse.json({ error: 'IP is required' }, { status: 400 });
    const { db } = await connectToDatabase();

    // If email is not provided, try to find it by IP (for verified users)
    let userEmail = email;
    if (!userEmail) {
      const customer = await db.collection('customers').findOne({ ips: ip });
      if (customer && customer.email) {
        userEmail = customer.email;
      } else {
        userEmail = 'non verified';
      }
    }

    // Check if a feedback record already exists for this IP or email
    const query = userEmail && userEmail !== 'non verified'
      ? { $or: [ { ip }, { email: userEmail } ] }
      : { ip };
    const existingFeedback = await db.collection('copyFeedback').findOne(query);
    if (existingFeedback) {
      return NextResponse.json({ success: false, message: 'Feedback already exists for this IP or email.', ip });
    }

    // Insert a new copy feedback record
    await db.collection('copyFeedback').insertOne({
      ip,
      email: userEmail,
      copyTimestamp: new Date(),
      feedbackStatus: 'pending',
      feedbackTime: null,
    });

    return NextResponse.json({ success: true, ip });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
} 