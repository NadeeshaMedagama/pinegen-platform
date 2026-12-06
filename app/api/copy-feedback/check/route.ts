import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch (e) {
      // Empty or invalid body
    }
    const { ip, email } = body;
    
    if (!ip) {
      return NextResponse.json(
        { error: 'IP is required', showFeedback: false },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();

    // Build query to find pending feedback records
    const query: any = {
      ip,
      feedbackStatus: 'pending',
    };

    // If email is provided, also check by email
    if (email && email !== 'non verified') {
      query.$or = [{ ip }, { email }];
    }

    // Find pending feedback record
    const pendingFeedback = await db.collection('copyFeedback').findOne(query);

    if (pendingFeedback) {
      return NextResponse.json({
        showFeedback: true,
        recordId: pendingFeedback._id.toString(),
      });
    }

    return NextResponse.json({
      showFeedback: false,
    });
  } catch (error: any) {
    console.error('Error checking feedback:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error', showFeedback: false },
      { status: 500 }
    );
  }
}

