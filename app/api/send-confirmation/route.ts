import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';
import {
  isPaymentEmailLogOnly,
  sendPaymentConfirmationEmailCore,
} from '@/lib/paymentConfirmationEmail';

export async function POST(request: NextRequest) {
  try {
    const { stripeCustomerId } = await request.json();

    // Validate required parameters
    if (!stripeCustomerId) {
      return NextResponse.json(
        { error: 'Stripe customer ID is required' },
        { status: 400 }
      );
    }

    if (!process.env.RESEND_API_KEY && !isPaymentEmailLogOnly()) {
      await serverLogger.error(
        'RESEND_API_KEY is not set',
        new Error('Email service configuration error'),
        { route: 'send-confirmation' },
        request
      );
      return NextResponse.json(
        { error: 'Email service configuration error' },
        { status: 500 }
      );
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // 1. Look up the payment record
    const payment = await db.collection('payments').findOne({
      stripeCustomerId: stripeCustomerId,
      paymentStatus: 'paid' // Only send emails for successful payments
    });

    if (!payment) {
      await serverLogger.info(
        'No successful payment found for customer ID',
        { stripeCustomerId },
        request
      );
      return NextResponse.json(
        { error: 'No successful payment found for this customer' },
        { status: 404 }
      );
    }

    // 2. Get customer information (optional; core also resolves by payment email)
    let customer = await db.collection('customers').findOne({
      stripeCustomerId: stripeCustomerId
    });
    if (!customer && payment.email) {
      const normalized = String(payment.email).toLowerCase().trim();
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      customer = await db.collection('customers').findOne({
        email: new RegExp(`^${escaped}$`, 'i'),
      });
    }

    await serverLogger.info(
      'Preparing to send payment confirmation email',
      {
        to: customer?.email ?? payment.email,
        package: payment.package,
        billingType: payment.billingType,
        amount: payment.amount,
      },
      request
    );

    try {
      const emailResult = await sendPaymentConfirmationEmailCore({
        db,
        stripeCustomerId,
        fallbackEmail: customer?.email ?? payment.email ?? null,
        paymentRecord: {
          package: payment.package,
          billingType: payment.billingType,
          amount: payment.amount,
          paidAt: payment.paidAt,
        },
      });

      if (!emailResult.success) {
        throw new Error(emailResult.error || 'Send failed');
      }

      return NextResponse.json({
        success: true,
        message: 'Payment confirmation email sent successfully',
        sentTo: emailResult.sentTo || customer.email
      });

    } catch (emailError: any) {
      await serverLogger.error(
        'Failed to send payment confirmation email',
        emailError,
        { code: emailError.statusCode, details: emailError.details },
        request
      );

      return NextResponse.json(
        { error: 'Failed to send payment confirmation email' },
        { status: 500 }
      );
    }

  } catch (error: any) {
    await serverLogger.error(
      'Error in payment confirmation API',
      error instanceof Error ? error : new Error(String(error)),
      {},
      request
    );
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      },
      { status: 500 }
    );
  }
}

// Optional: GET method for testing/health check
export async function GET() {
  return NextResponse.json({
    message: 'Payment confirmation email service is running',
    timestamp: new Date().toISOString()
  });
}
