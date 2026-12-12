/**
 * API Route Logger
 * Helper utilities for logging API route requests and responses
 * Includes performance monitoring and security detection
 * Now uses unified serverLogger format
 */

import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "./serverLogger";
import { dbLogSecurity, dbLogPerformance } from "./dbLogger";

/**
 * Log API route response using unified format
 * All logs now go through serverLogger with consistent format
 */
export async function logApiResponse(
  request: NextRequest,
  status: number,
  statusText?: string,
  startTime?: number
): Promise<void> {
  try {
    const path = request.nextUrl.pathname;
    const method = request.method;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    
    // Calculate duration if startTime provided
    const duration = startTime ? Date.now() - startTime : undefined;
    const statusMsg = statusText || getStatusText(status);
    
    // Extract route name for file display
    const routePath = path.replace("/api/", "").replace(/^\/+/, "");
    const fileName = routePath ? `${routePath}/route.ts` : "unknown/route.ts";
    
    // Determine status icon and level
    const statusIcon = status >= 200 && status < 300 ? "✓" : status >= 400 ? "✗" : "⊘";
    const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
    
    // Build unified log message
    const message = `[ROUTE] | ${statusIcon} ${status} ${statusMsg} | ${method} ${path}${duration !== undefined ? ` (${duration}ms)` : ""}`;
    
    // Log using unified serverLogger format
    const logContext = {
      module: "api",
      category: "ROUTE",
      route: path,
      method,
      statusCode: status,
      statusText: statusMsg,
      duration,
      fileName,
      ip,
      functionName: "logApiResponse",
    };
    
    if (level === "error") {
      await serverLogger.error(message, new Error(`HTTP ${status}: ${statusMsg}`), logContext, request);
    } else if (level === "warn") {
      await serverLogger.warn(message, logContext, request);
    } else {
      await serverLogger.info(message, logContext, request);
    }
  } catch (error) {
    // Silently fail - don't break the application if logging fails
    // Use serverLogger for error logging too
    try {
      await serverLogger.error(
        "[API Logger] Failed to log response",
        error instanceof Error ? error : new Error(String(error)),
        { module: "api-logger" }
      );
    } catch {
      // Final fallback - avoid infinite loops
    }
  }
}

/**
 * Get status text from status code
 */
function getStatusText(status: number): string {
  const statusTexts: { [key: number]: string } = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
  };
  return statusTexts[status] || "Unknown";
}

/**
 * Wrap API route handler to automatically log responses with performance tracking
 */
export function withApiLogging<T extends NextRequest>(
  handler: (request: T) => Promise<NextResponse>
) {
  return async (request: T): Promise<NextResponse> => {
    const startTime = Date.now();
    let response: NextResponse;

    try {
      response = await handler(request);
    } catch (error) {
      // Log error before rethrowing
      await dbLogSecurity(
        `API handler error: ${request.method} ${request.nextUrl.pathname}`,
        "suspicious",
        {
          module: "api",
          method: request.method,
          path: request.nextUrl.pathname,
          error: error instanceof Error ? error.message : String(error),
        },
        request as any
      );
      throw error;
    }

    // Log the response with timing
    await logApiResponse(
      request,
      response.status,
      response.statusText,
      startTime
    );

    return response;
  };
}

/**
 * Create a request timer wrapper for manual timing
 */
export function createRequestTimer(request: NextRequest): {
  start: () => void;
  end: () => number;
  logResponse: (status: number, statusText?: string) => Promise<void>;
} {
  let startTime: number | undefined;

  return {
    start: () => {
      startTime = Date.now();
    },
    end: () => {
      if (startTime) {
        return Date.now() - startTime;
      }
      return 0;
    },
    logResponse: async (status: number, statusText?: string) => {
      await logApiResponse(request, status, statusText, startTime);
    },
  };
}
