import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Collection, ObjectId } from 'mongodb';
import { SupportChat } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';

export async function POST(request: NextRequest) {
  try {
    const { chatId, email, userId, anonId } = await request.json();
    
    if (!chatId && !email && !userId && !anonId) {
      return NextResponse.json({ error: 'Missing identifier' }, { status: 400 });
    }
    
    const { db } = await connectToDatabase();
    const supportChatsCollection = db.collection('supportChats') as Collection<SupportChat>;
    
    // Determine query (priority: chatId > email > userId > anonId)
    let query: any;
    if (chatId) {
      query = { _id: new ObjectId(chatId) };
    } else if (email) {
      query = { email };
    } else if (userId) {
      query = { userId };
    } else {
      query = { anonId };
    }
    
    // Mark all user messages in the chat as read
    const result = await supportChatsCollection.updateOne(
      query,
      {
        $set: {
          "messages.$[userMsg].hasUnread": false,
          hasUnread: false
        }
      },
      {
        arrayFilters: [
          { "userMsg.from": "user", "userMsg.hasUnread": true }
        ]
      }
    );
    
    if (result.matchedCount === 0) {
      await serverLogger.warn(
        '[Support Chat] Mark read: chat not found',
        { chatId, email, userId, anonId, module: 'support-chat' },
        request
      );
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }

    await serverLogger.info(
      '[Support Chat] Chat marked as read',
      {
        module: 'support-chat',
        chatId: chatId || undefined,
        email: email || undefined,
        modifiedCount: result.modifiedCount,
      },
      request
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    await serverLogger.error(
      '[Support Chat] Error marking chat as read',
      error instanceof Error ? error : new Error(String(error)),
      { module: 'support-chat' },
      request
    );
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
} 