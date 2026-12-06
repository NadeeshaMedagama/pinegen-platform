import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(request: NextRequest) {
  // Notifications feature is hidden from users but API is preserved
  return NextResponse.json(
    { error: 'Notifications feature is currently disabled' },
    { status: 403 }
  );
}

export async function POST(request: NextRequest) {
  // Notifications feature is hidden from users but API is preserved
  return NextResponse.json(
    { error: 'Notifications feature is currently disabled' },
    { status: 403 }
  );
} 