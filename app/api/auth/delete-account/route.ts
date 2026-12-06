import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { parse } from 'cookie';
import { getStripe } from '@/lib/stripe';

function getUTCTimeString() {
  return new Date().toISOString();
}

export async function POST(request: NextRequest) {
  try {
    // Read cookies from the request
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = parse(cookieHeader);
    const token = cookies.auth_token;

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication token missing' },
        { status: 401 }
      );
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Find user by token
    const user = await db.collection('customers').findOne({ token });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const userEmail = user.email;
    const stripeCustomerId = user.stripeCustomerId;

    // Initialize Stripe at runtime (not build time)
    const stripe = getStripe();

    // Cancel all active Stripe subscriptions if they exist
    if (stripeCustomerId) {
      try {
        // Check if Stripe customer exists and is valid
        try {
          const stripeCustomer = await stripe.customers.retrieve(stripeCustomerId);
          
          if (!(stripeCustomer as any)?.deleted) {
            // Get all active subscriptions for this customer
            const activeSubs = await stripe.subscriptions.list({
              customer: stripeCustomerId,
              status: 'active',
              limit: 100,
            });

            // Cancel all active subscriptions immediately
            for (const sub of activeSubs.data) {
              try {
                await stripe.subscriptions.cancel(sub.id);
                } catch (subError: any) {
                console.error(`Failed to cancel subscription ${sub.id}:`, subError.message);
                // Continue with other subscriptions even if one fails
              }
            }

            // Also check for any subscriptions in database that might not be in Stripe
            const userPackage = await db.collection('userPackages').findOne({ email: userEmail });
            const subscriptionId = userPackage?.subscriptionId || user.subscriptionId;

            if (subscriptionId) {
              try {
                // Try to cancel this subscription too (in case it's in a different state)
                await stripe.subscriptions.cancel(subscriptionId);
                } catch (subError: any) {
                // Subscription might already be canceled or not exist
                }
            }
          }
        } catch (stripeError: any) {
          // Continue with account deletion even if Stripe customer doesn't exist
        }
      } catch (error: any) {
        console.error('Error canceling Stripe subscriptions:', error);
        // Continue with account deletion even if subscription cancellation fails
      }
    } else {
      // Check for subscriptionId in userPackages even without stripeCustomerId
      const userPackage = await db.collection('userPackages').findOne({ email: userEmail });
      const subscriptionId = userPackage?.subscriptionId || user.subscriptionId;

      if (subscriptionId) {
        try {
          await stripe.subscriptions.cancel(subscriptionId);
          } catch (subError: any) {
          console.error(`Failed to cancel subscription ${subscriptionId}:`, subError.message);
        }
      }
    }

    // Update database to mark subscriptions as canceled
    await db.collection('customers').updateOne(
      { token },
      { 
        $set: { 
          isDeleted: true,
          deletedAt: getUTCTimeString(),
          token: '', // Clear the token to logout the user
          subscriptionStatus: 'canceled',
          subscriptionId: null,
          'referral.isActive': false,
        } 
      }
    );

    // Update userPackages collection
    await db.collection('userPackages').updateOne(
      { email: userEmail },
      { 
        $set: { 
          subscriptionId: null, 
          subscriptionCanceled: true 
        } 
      }
    );

    return NextResponse.json({
      success: true,
      message: 'Account deleted successfully. All subscriptions have been canceled.'
    });

  } catch (error: any) {
    console.error('Delete account error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}