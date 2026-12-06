import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(request: NextRequest) {
  try {
    const { recordId, feedbackStatus, feedbackMessage } = await request.json();
    if (!recordId || !feedbackStatus) {
      return NextResponse.json({ error: 'recordId and feedbackStatus are required' }, { status: 400 });
    }
    if (!['satisfied', 'not_satisfied', 'ignored'].includes(feedbackStatus)) {
      return NextResponse.json({ error: 'Invalid feedbackStatus' }, { status: 400 });
    }
    const { db } = await connectToDatabase();
    const updateFields: any = {
      feedbackStatus,
      feedbackTime: new Date(),
    };
    if (typeof feedbackMessage === 'string') {
      updateFields.feedbackMessage = feedbackMessage;
    }
    await db.collection('copyFeedback').updateOne(
      { _id: new ObjectId(recordId) },
      { $set: updateFields }
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
} 