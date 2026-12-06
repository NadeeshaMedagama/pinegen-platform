import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '../../../lib/mongodb';
import { getLocationFromIp } from '@/lib/geoip';
import { serverLogger } from '@/lib/serverLogger';

const FREE_TRIAL_LIMIT = 5;

// Utility function to round credits up (ceiling) to 4 decimal places
const roundCreditsCeiling = (value: number): number => {
  return Math.ceil(value * 10000) / 10000;
};

// Credit costs for different request types
const CREDIT_COSTS: { [key: string]: number } = {
  'code': 1.0,
  'fix': 1.0,
  'explain': 0.5,
  'ask': 0.25,
  'chat': 0.25,
  'Generate': 1.0,
  'Explain': 0.5,
  'Other': 0.25,
};

export async function POST(request: NextRequest) {
  try {
    const { db } = await connectToDatabase();
    
    // Parse request body to get credit cost and optional trial flag
    const body = await request.json().catch(() => ({}));
    const requestType = body.requestType || 'code'; // Default to 'code' if not specified
    const creditCost = CREDIT_COSTS[requestType] || CREDIT_COSTS['code']; // Default to 1.0
    const isTrial = body.trial === true; // When true, allow IP-based trial credits even for registered users

    // Get IP address
    let ip =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    // For localhost/dev environments, use a consistent identifier
    if (ip === '::1' || ip === '127.0.0.1' || ip === '::ffff:127.0.0.1') {
      // Keep localhost as is for development, but you might want to use session-based tracking
      // For now, we'll track by IP even for localhost
    }

    // Check if this IP is associated with any registered customer
    const customerWithIp = await db.collection('customers').findOne({ ips: ip });
    if (customerWithIp && !isTrial) {
      // Registered users (not on trial page) should use general-click endpoint, not this one
      return NextResponse.json(
        { error: 'Registered users should use general-click endpoint' },
        { status: 400 }
      );
    }

    // Get current tracking data - use creditsUsed (decimal) instead of clicks (integer)
    const currentTracking = await db.collection('userTracking').findOne({ ip });
    // Support both old format (clicks) and new format (creditsUsed)
    const currentCredits = currentTracking?.creditsUsed ?? (currentTracking?.clicks || 0);

    // Check if user has enough credits for this specific request type
    const newCredits = currentCredits + creditCost;
    if (newCredits > FREE_TRIAL_LIMIT) {
      await serverLogger.info("Insufficient credits for request", {
        ip,
        currentCredits,
        creditCost,
        newCredits,
        limit: FREE_TRIAL_LIMIT,
        requestType,
      }, request);

      return NextResponse.json({
        success: false,
        limitReached: true,
        insufficientCredits: true,
        used: roundCreditsCeiling(currentCredits),
        total: FREE_TRIAL_LIMIT,
        required: creditCost,
        available: roundCreditsCeiling(FREE_TRIAL_LIMIT - currentCredits),
        data: currentTracking,
      });
    }

    // Also check if current credits alone are at or above limit
    if (currentCredits >= FREE_TRIAL_LIMIT) {
      await serverLogger.info("Credit limit already reached for anonymous user", {
        ip,
        currentCredits,
        limit: FREE_TRIAL_LIMIT,
      }, request);

      return NextResponse.json({
        success: false,
        limitReached: true,
        insufficientCredits: true,
        used: roundCreditsCeiling(currentCredits),
        total: FREE_TRIAL_LIMIT,
        required: creditCost,
        available: 0,
        data: currentTracking,
      });
    }

    // Atomically increment credits and update lastVisit
    // Use findOneAndUpdate with condition to prevent race conditions
    const geoLocation = await getLocationFromIp(ip);
    const now = new Date();

    // Try to increment atomically - only if under limit.
    // Filter must not use $expr (MongoDB disallows $expr in query when upsert: true).
    const updateResult = await db.collection('userTracking').findOneAndUpdate(
      {
        ip,
        $or: [
          { creditsUsed: { $exists: false }, clicks: { $exists: false } },
          { creditsUsed: { $lt: FREE_TRIAL_LIMIT } },
          { creditsUsed: { $exists: false }, clicks: { $lt: FREE_TRIAL_LIMIT } }
        ]
      },
      {
        $inc: { creditsUsed: creditCost },
        $set: {
          lastVisit: now,
          ...(geoLocation && { lastKnownLocation: geoLocation })
        }
      },
      {
        upsert: true,
        returnDocument: 'after'
      }
    );

    let updatedTracking;
    let newCreditsUsed;

    if (updateResult) {
      // Update was successful
      updatedTracking = updateResult;
      // Migrate from clicks to creditsUsed if needed
      if (updatedTracking.creditsUsed === undefined && updatedTracking.clicks !== undefined) {
        // This shouldn't happen with the update above, but handle it just in case
        newCreditsUsed = updatedTracking.clicks || creditCost;
      } else {
        newCreditsUsed = updatedTracking.creditsUsed || creditCost;
      }
    } else {
      // Update failed - likely because limit was reached between check and update
      // Fetch current state to verify
      const current = await db.collection('userTracking').findOne({ ip });
      const currentCreds = current?.creditsUsed ?? (current?.clicks || 0);
      
      if (currentCreds + creditCost > FREE_TRIAL_LIMIT || currentCreds >= FREE_TRIAL_LIMIT) {
        // Limit would be exceeded or already reached
        return NextResponse.json({
          success: false,
          limitReached: true,
          insufficientCredits: true,
          used: roundCreditsCeiling(currentCreds),
          total: FREE_TRIAL_LIMIT,
          required: creditCost,
          available: roundCreditsCeiling(Math.max(0, FREE_TRIAL_LIMIT - currentCreds)),
          data: current,
        });
      }
      
      // Fallback - direct update (no $setOnInsert to avoid path conflict)
      const fallbackResult = await db.collection('userTracking').findOneAndUpdate(
        { ip },
        {
          $inc: { creditsUsed: creditCost },
          $set: { 
            lastVisit: now,
            ...(geoLocation && { lastKnownLocation: geoLocation })
          }
        },
        {
          upsert: true,
          returnDocument: 'after'
        }
      );
      updatedTracking = fallbackResult || current;
      newCreditsUsed = updatedTracking?.creditsUsed ?? (updatedTracking?.clicks || 0) + creditCost;
    }

    await serverLogger.businessEvent("Credit incremented for anonymous user", {
      ip,
      previousCredits: currentCredits,
      creditCost,
      newCredits: newCreditsUsed,
      limit: FREE_TRIAL_LIMIT,
      requestType,
    }, request);

    return NextResponse.json({
      success: true,
      limitReached: false,
      used: roundCreditsCeiling(newCreditsUsed),
      total: FREE_TRIAL_LIMIT,
      data: updatedTracking,
    });
  } catch (error: any) {
    try {
      await serverLogger.error("Error in track-increment", error, request);
    } catch (logErr) {
      // Avoid double-throw if logging fails
    }
    const message = error?.message || 'Internal server error';
    return NextResponse.json(
      { error: message, success: false },
      { status: 500 }
    );
  }
}

