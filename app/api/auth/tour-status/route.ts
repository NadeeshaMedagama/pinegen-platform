import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { parse } from 'cookie';
import { serverLogger } from '@/lib/serverLogger';
import { logApiResponse } from '@/lib/apiLogger';

export async function GET(request: NextRequest) {
  try {
    // Read cookies from the request
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;

    await serverLogger.info('Tour API: Checking status for token', {
      module: 'tour',
      token: token ? 'present' : 'missing',
    }, request);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication token missing' },
        { status: 401 }
      );
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Find user by token
    const user = await db.collection('customers').findOne(
      { token },
      { 
        projection: {
          hasSeenDashboardTour: 1,
          email: 1
        } 
      }
    );

    await serverLogger.info('Tour API: Found user', {
      module: 'tour',
      found: user ? 'yes' : 'no',
      hasSeenDashboardTour: user?.hasSeenDashboardTour,
    }, request);

    if (!user) {
      const response = NextResponse.json(
        { error: 'Authentication failed' },
        { status: 401 }
      );
      await logApiResponse(request, 401);
      return response;
    }

    const response = NextResponse.json({
      hasSeenTour: user.hasSeenDashboardTour === true,
      email: user.email
    });

    // Add cache control headers
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');

    await logApiResponse(request, 200);
    return response;

  } catch (error: any) {
    await serverLogger.error('Tour status check error', error, { module: 'tour' }, request);
    const response = NextResponse.json(
      { error: 'Failed to check tour status' },
      { status: 500 }
    );
    await logApiResponse(request, 500);
    return response;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Read cookies from the request
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;

    await serverLogger.info('Tour API: Updating status for token', {
      module: 'tour',
      token: token ? 'present' : 'missing',
    }, request);

    if (!token) {
      const response = NextResponse.json(
        { error: 'Authentication token missing' },
        { status: 401 }
      );
      await logApiResponse(request, 401);
      return response;
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Check if this is a reset request
    const body = await request.json();
    const isReset = body?.reset === true;

    await serverLogger.info('Tour API: Setting hasSeenDashboardTour', {
      module: 'tour',
      hasSeenDashboardTour: !isReset,
      isReset,
    }, request);

    // Update user's tour completion status
    const result = await db.collection('customers').updateOne(
      { token },
      { 
        $set: { 
          hasSeenDashboardTour: isReset ? false : true,
          updatedAt: new Date()
        } 
      }
    );

    await serverLogger.info('Tour API: Update result', {
      module: 'tour',
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    }, request);

    if (result.matchedCount === 0) {
      const response = NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
      await logApiResponse(request, 404);
      return response;
    }

    const response = NextResponse.json({
      success: true,
      message: isReset ? 'Tour status reset' : 'Tour completion recorded'
    });

    // Add cache control headers
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');

    await logApiResponse(request, 200);
    return response;

  } catch (error: any) {
    await serverLogger.error('Tour completion error', error, { module: 'tour' }, request);
    const response = NextResponse.json(
      { error: 'Failed to record tour completion' },
      { status: 500 }
    );
    await logApiResponse(request, 500);
    return response;
  }
} 