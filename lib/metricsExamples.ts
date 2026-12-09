/**
 * Prometheus Metrics Usage Examples
 * 
 * This file contains examples of how to use Prometheus metrics in your API routes.
 * These are reference examples - copy and adapt as needed.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  withMetrics,
  trackDatabaseOperation,
  trackRequestMetrics,
} from './metricsMiddleware';
import {
  aiGenerationRequests,
  aiGenerationDuration,
  authEvents,
  paymentEvents,
} from './prometheus';

// ============================================================================
// EXAMPLE 1: Using withMetrics wrapper (Recommended)
// ============================================================================

/**
 * Example: Simple API route with automatic metrics tracking
 */
async function exampleHandler(req: NextRequest) {
  // Your route logic here
  const data = { message: 'Hello World' };
  return NextResponse.json(data);
}

// Export with metrics wrapper
export const GET = withMetrics(exampleHandler);
export const POST = withMetrics(exampleHandler);

// ============================================================================
// EXAMPLE 2: Manual metrics tracking
// ============================================================================

/**
 * Example: Manual tracking for more control
 */
export async function manualTrackingExample(req: NextRequest) {
  const startTime = Date.now();
  const method = req.method;
  const route = req.nextUrl.pathname;

  try {
    // Your logic here
    const result = await someOperation();
    
    const response = NextResponse.json({ data: result });
    const duration = Date.now() - startTime;
    
    // Track the request
    trackRequestMetrics(method, route, 200, duration);
    
    return response;
  } catch (error) {
    const duration = Date.now() - startTime;
    trackRequestMetrics(method, route, 500, duration);
    throw error;
  }
}

// ============================================================================
// EXAMPLE 3: Database operations with metrics
// ============================================================================

/**
 * Example: Track database queries
 */
export async function databaseExample(req: NextRequest) {
  const result = await trackDatabaseOperation(
    'find',
    'users',
    async () => {
      // Your database operation
      const { db } = await connectToDatabase();
      return await db.collection('users').find({}).toArray();
    }
  );

  return NextResponse.json({ users: result });
}

// ============================================================================
// EXAMPLE 4: Business metrics - AI Generation
// ============================================================================

/**
 * Example: Track AI generation requests
 */
export async function aiGenerationExample(req: NextRequest) {
  const timer = aiGenerationDuration.startTimer({ type: 'pine-script' });
  
  try {
    // Your AI generation logic
    const generatedCode = await generatePineScript();
    
    // Track successful generation
    aiGenerationRequests.inc({ type: 'pine-script', status: 'success' });
    
    return NextResponse.json({ code: generatedCode });
  } catch (error) {
    // Track failed generation
    aiGenerationRequests.inc({ type: 'pine-script', status: 'error' });
    throw error;
  } finally {
    // Stop the timer
    timer();
  }
}

// ============================================================================
// EXAMPLE 5: Authentication events
// ============================================================================

/**
 * Example: Track authentication events
 */
export async function loginExample(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    
    // Your authentication logic
    const user = await authenticateUser(email, password);
    
    if (user) {
      // Track successful login
      authEvents.inc({ event_type: 'login', status: 'success' });
      return NextResponse.json({ token: user.token });
    } else {
      // Track failed login
      authEvents.inc({ event_type: 'login', status: 'failure' });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
  } catch (error) {
    authEvents.inc({ event_type: 'login', status: 'error' });
    throw error;
  }
}

// ============================================================================
// EXAMPLE 6: Payment events
// ============================================================================

/**
 * Example: Track payment events
 */
export async function paymentExample(req: NextRequest) {
  try {
    const { amount, provider } = await req.json();
    
    // Your payment processing logic
    const payment = await processPayment(amount, provider);
    
    if (payment.success) {
      paymentEvents.inc({
        event_type: 'checkout',
        status: 'completed',
        provider: provider || 'stripe',
      });
      return NextResponse.json({ payment });
    } else {
      paymentEvents.inc({
        event_type: 'checkout',
        status: 'failed',
        provider: provider || 'stripe',
      });
      return NextResponse.json({ error: 'Payment failed' }, { status: 400 });
    }
  } catch (error) {
    paymentEvents.inc({
      event_type: 'checkout',
      status: 'error',
      provider: 'unknown',
    });
    throw error;
  }
}

// ============================================================================
// Helper functions (these would be in your actual codebase)
// ============================================================================

async function someOperation() {
  return { result: 'data' };
}

async function connectToDatabase() {
  // Your database connection logic
  return { db: {} as any };
}

async function generatePineScript() {
  // Your AI generation logic
  return '// Generated code';
}

async function authenticateUser(email: string, password: string) {
  // Your authentication logic
  return { token: 'token' };
}

async function processPayment(amount: number, provider: string) {
  // Your payment processing logic
  return { success: true };
}

