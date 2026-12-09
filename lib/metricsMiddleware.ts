/**
 * Metrics Middleware Utility
 * 
 * Helper functions to track metrics in Next.js API routes and Express middleware.
 * This integrates with the Prometheus metrics registry.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  trackHttpRequest,
  trackApiError,
  trackRateLimit,
  trackSuspiciousActivity,
  trackDatabaseQuery,
  healthStatus,
  healthCheckDuration,
} from './prometheus';
import { checkRateLimit, detectSuspiciousActivity } from './serverHealthMonitor';

/**
 * Wrapper for Next.js API route handlers to automatically track metrics
 */
export function withMetrics<T = any>(
  handler: (req: NextRequest, context?: any) => Promise<NextResponse<T>>
) {
  return async (req: NextRequest, context?: any): Promise<NextResponse<T>> => {
    const startTime = Date.now();
    const method = req.method;
    const route = req.nextUrl.pathname;
    let statusCode = 500;
    let requestSize = 0;
    let responseSize = 0;

    try {
      // Get request size from Content-Length header
      const contentLength = req.headers.get('content-length');
      if (contentLength) {
        requestSize = parseInt(contentLength, 10) || 0;
      }

      // Check rate limiting
      const ip = getClientIp(req);
      const rateLimitCheck = checkRateLimit(ip);
      
      if (!rateLimitCheck.allowed) {
        trackRateLimit(ip, route);
        return NextResponse.json(
          { error: rateLimitCheck.reason || 'Rate limit exceeded' },
          { status: 429 }
        ) as NextResponse<T>;
      }

      // Detect suspicious activity
      detectSuspiciousActivity(ip, route, req.headers.get('user-agent') || undefined);

      // Execute the handler
      const response = await handler(req, context);
      
      statusCode = response.status;
      
      // Try to get response size (if available)
      const responseContentLength = response.headers.get('content-length');
      if (responseContentLength) {
        responseSize = parseInt(responseContentLength, 10) || 0;
      }

      // Track the request
      const duration = Date.now() - startTime;
      trackHttpRequest(method, route, statusCode, duration, requestSize, responseSize);

      // Track errors
      if (statusCode >= 400) {
        const errorType = statusCode >= 500 ? 'server_error' : 'client_error';
        trackApiError(route, errorType, statusCode);
      }

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // Track the failed request
      trackHttpRequest(method, route, statusCode, duration, requestSize, responseSize);
      
      // Track the error
      const errorType = error instanceof Error ? error.constructor.name : 'unknown_error';
      trackApiError(route, errorType, statusCode);

      // Re-throw to let Next.js handle it
      throw error;
    }
  };
}

/**
 * Track database operation with metrics
 */
export async function trackDatabaseOperation<T>(
  operation: string,
  collection: string,
  dbOperation: () => Promise<T>
): Promise<T> {
  const startTime = Date.now();
  
  try {
    const result = await dbOperation();
    const duration = Date.now() - startTime;
    trackDatabaseQuery(operation, collection, duration, 'success');
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    trackDatabaseQuery(operation, collection, duration, 'error');
    throw error;
  }
}

/**
 * Track health check with metrics
 */
export async function trackHealthCheck(
  service: string,
  component: string,
  checkFunction: () => Promise<boolean>
): Promise<boolean> {
  const startTime = Date.now();
  
  try {
    const isHealthy = await checkFunction();
    const duration = Date.now() - startTime;
    
    // Update health status gauge (1 = healthy, 0 = unhealthy)
    healthStatus.set({ service, component }, isHealthy ? 1 : 0);
    
    // Track health check duration
    healthCheckDuration.observe({ service, component }, duration / 1000);
    
    return isHealthy;
  } catch (error) {
    const duration = Date.now() - startTime;
    
    // Mark as unhealthy
    healthStatus.set({ service, component }, 0);
    
    // Track health check duration even on error
    healthCheckDuration.observe({ service, component }, duration / 1000);
    
    throw error;
  }
}

/**
 * Get client IP address from request
 */
function getClientIp(req: NextRequest): string {
  // Try various headers that might contain the real IP
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  
  // Fallback to a default value if IP cannot be determined
  return 'unknown';
}

/**
 * Manual tracking function for cases where you can't use the wrapper
 */
export function trackRequestMetrics(
  method: string,
  route: string,
  statusCode: number,
  duration: number,
  requestSize?: number,
  responseSize?: number
): void {
  trackHttpRequest(method, route, statusCode, duration, requestSize, responseSize);
  
  if (statusCode >= 400) {
    const errorType = statusCode >= 500 ? 'server_error' : 'client_error';
    trackApiError(route, errorType, statusCode);
  }
}

