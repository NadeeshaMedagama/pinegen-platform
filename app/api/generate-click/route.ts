import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { email, source, deviceType } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    const now = new Date();

    // Ensure userPackages document exists
    let userPackage = await db.collection('userPackages').findOne({ email });
    if (!userPackage) {
      await db.collection('userPackages').insertOne({
        email,
        package: 'hobby',
        numberOfClicks: 0,
        numberOfThreads: 0,
        numberOfLogins: 0,
        numberOfAICodeGenerations: 0,
        extraAICodeGenerations: 0,
        numberOfGenerateClicks: 0,
        promptInputs: [],
        lastPromptAt: null
      });
    }

    // Increment generate click count
    await db.collection('userPackages').updateOne(
      { email },
      {
        $inc: { numberOfGenerateClicks: 1 },
        $set: {
          lastGenerateClickAt: now,
          ...(deviceType ? { lastGenerateClickDevice: deviceType } : {}),
          ...(source ? { lastGenerateClickSource: source } : {})
        }
      }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}


