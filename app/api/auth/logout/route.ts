import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import {
  appendClearAuthCookies,
  applyNoStoreHeaders,
  getAuthTokenFromRequest,
} from '@/lib/authSession';

export async function POST(request: NextRequest) {
  try {
    const token = getAuthTokenFromRequest(request);

    // Clear the user's token from the database if it exists
    if (token) {
      try {
        const { db } = await connectToDatabase();
        await db.collection('customers').updateOne(
          { token },
          { $unset: { token: "" } }
        );
        } catch (error) {
        console.error('Error clearing token from database:', error);
        // Continue with logout even if database clear fails
      }
    }

    // Prepare response
    const response = NextResponse.json({ success: true });
    appendClearAuthCookies(response, request);
    return applyNoStoreHeaders(response);
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear the cookies even if there's an error
    const errResponse = NextResponse.json({ success: true });
    appendClearAuthCookies(errResponse, request);
    return applyNoStoreHeaders(errResponse);
  }
} 