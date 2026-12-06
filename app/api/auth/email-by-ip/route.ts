import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { ip } = await request.json();
    if (!ip) return NextResponse.json({ error: 'IP is required' }, { status: 400 });
    const { db } = await connectToDatabase();
    const customer = await db.collection('customers').findOne({ ips: ip });
    if (customer && customer.email) {
      return NextResponse.json({ email: customer.email });
    }
    return NextResponse.json({ email: null });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
} 