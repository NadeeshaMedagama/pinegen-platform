/**
 * API endpoint for client-side error reporting - DISABLED.
 * No logging, no processing; returns success so clients do not retry.
 */

import { NextRequest, NextResponse } from "next/server";

export async function POST(_request: NextRequest) {
  // Endpoint disabled: no logging, no DB, no processing
  return NextResponse.json({ success: true });
}
