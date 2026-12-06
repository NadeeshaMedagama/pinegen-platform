//thread-logs API route to handle fetching and saving thread logs

import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  const threadId = searchParams.get('threadId');
  const limit = parseInt(searchParams.get('limit') || '50');

  try {
    const { db } = await connectToDatabase();
    
    // Build query based on parameters 
    const query: any = {};
    if (email) query.email = email;
    if (threadId) query.threadId = threadId;
    
    // Get thread logs with optional filtering
    const threadLogs = await db.collection('threadLogs')
      .find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    
    await serverLogger.info('Thread logs fetched successfully', {
      email,
      threadId,
      count: threadLogs.length,
      limit,
    }, request);

    return NextResponse.json({
      success: true,
      count: threadLogs.length,
      threadLogs: threadLogs
    });
    
  } catch (error: any) {
    await serverLogger.error('Failed to fetch thread logs', error, {
      email,
      threadId,
      limit,
    }, request);
    return NextResponse.json(
      { error: 'Failed to fetch thread logs', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let email: string | undefined;
  let threadId: string | undefined;
  let query: string | undefined;
  let messageType: string | undefined;

  try {
    const body = await request.json();
    ({ email, threadId, query, messageType } = body);

    // Validate required fields
    if (!email || !query) {
      return NextResponse.json(
        { error: 'Email and query are required' },
        { status: 400 }
      );
    }

    // Real-time logs only: no database persistence
    await serverLogger.businessEvent('Thread log (real-time only)', {
      email,
      threadId: threadId || null,
      messageType: messageType || 'manual',
    }, request);

    return NextResponse.json({
      success: true,
      message: 'Thread log received (real-time only, not persisted)'
    });
    
  } catch (error: any) {
    await serverLogger.error('Failed to save thread log', error, {
      email,
      threadId,
      messageType,
    }, request);
    return NextResponse.json(
      { error: 'Failed to save thread log', details: error.message },
      { status: 500 }
    );
  }
}
