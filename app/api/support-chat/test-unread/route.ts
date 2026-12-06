import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';

export async function POST(request: NextRequest) {
  try {
    const { testAnonId = 'test-' + Date.now() } = await request.json();
    
    const { db } = await connectToDatabase();
    const now = new Date().toISOString();
    
    // Create a test user message with hasUnread: true
    const messageData = {
      from: 'user',
      text: 'Test message for unread logic verification',
      createdAt: now,
      hasUnread: true // Explicitly test this
    };
    
    // Creating test message
    
    const result = await db.collection('supportChats').updateOne(
      { anonId: testAnonId },
      {
        $setOnInsert: {
          userType: 'anonymous',
          anonId: testAnonId,
          createdAt: now
        },
        $set: { 
          updatedAt: now,
          hasUnread: true
        },
        $push: {
          messages: messageData
        } as any
      },
      { upsert: true }
    );
    
    // Upsert completed
    
    // Fetch the created message to verify
    const chat = await db.collection('supportChats').findOne({ anonId: testAnonId });
    const lastMessage = chat?.messages[chat.messages.length - 1];
    
    return NextResponse.json({
      success: true,
      testAnonId,
      lastMessage,
      hasUnreadField: lastMessage?.hasUnread !== undefined,
      unreadValue: lastMessage?.hasUnread
    });
  } catch (error: any) {
    await serverLogger.error(
      '[Support Chat] Test-unread error',
      error instanceof Error ? error : new Error(String(error)),
      { module: 'support-chat', test: true },
      request
    );
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
