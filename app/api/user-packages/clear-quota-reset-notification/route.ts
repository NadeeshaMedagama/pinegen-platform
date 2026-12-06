//clear-quota-reset-notification API route to clear the quota reset notification flag for a user

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }
    
    const { db } = await connectToDatabase();
    await db.collection('userPackages').updateOne(
      { email },
      { $set: { showQuotaResetNotification: false } }
    );
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to clear notification flag' }, { status: 500 });
  }
} 