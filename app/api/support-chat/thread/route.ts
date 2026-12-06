import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Collection, ObjectId } from 'mongodb';
import { SupportChat } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chatId = searchParams.get('chatId');
    
    if (!chatId) {
      return NextResponse.json({ error: 'Chat ID is required' }, { status: 400 });
    }
    
    const { db } = await connectToDatabase();
    const supportChatsCollection = db.collection('supportChats') as Collection<SupportChat>;
    
    // Get the full chat thread with all messages
    const chat = await supportChatsCollection.findOne({
      _id: new ObjectId(chatId) as any
    });
    
    if (!chat) {
      await serverLogger.warn(
        '[Support Chat] Thread not found',
        { chatId, module: 'support-chat' },
        request
      );
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }

    await serverLogger.info(
      '[Support Chat] Thread fetched (admin view)',
      {
        module: 'support-chat',
        chatId,
        email: chat.email,
        messageCount: chat.messages?.length ?? 0,
        hasUnread: chat.hasUnread,
      },
      request
    );

    return NextResponse.json({
      chat: {
        _id: chat._id,
        email: chat.email,
        userId: chat.userId,
        anonId: chat.anonId,
        userType: chat.userType,
        messages: chat.messages || [],
        updatedAt: chat.updatedAt,
        hasUnread: chat.hasUnread
      }
    });
  } catch (error) {
    await serverLogger.error(
      '[Support Chat] Error fetching chat thread',
      error instanceof Error ? error : new Error(String(error)),
      { module: 'support-chat' },
      request
    );
    return NextResponse.json(
      { error: 'Failed to fetch chat thread' },
      { status: 500 }
    );
  }
}
