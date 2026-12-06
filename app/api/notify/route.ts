import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

// Helper function to get Sri Lanka time
const getSriLankaTime = () => {
  const now = new Date();
  // Add 5 hours and 30 minutes for Sri Lanka time (UTC+5:30)
  return new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
};

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    // Basic validation
    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Prepare message document
    const messageDocument = {
      email,
      source: 'coming-soon',
      receivedAt: getSriLankaTime(),
      isRead: false
    };

    // Insert into messages collection
    const result = await db.collection('messages').insertOne(messageDocument);

    if (result.insertedId) {
      // Notification email saved
      return NextResponse.json({ 
        success: true, 
        message: 'Email received successfully. We will notify you when the page is ready!' 
      });
    } else {
      throw new Error('Failed to save email to database');
    }

  } catch (error: any) {
    console.error('Email notification submission error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 