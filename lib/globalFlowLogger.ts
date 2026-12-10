/**
 * Global Flow Logger
 * Comprehensive logging system for the entire application
 * Automatically tracks all routes, functions, and operations
 */

import { startFlow, endFlow, logStep, getFlowContext } from "./flowLogger";
import { NextRequest, NextResponse } from "next/server";

/**
 * Global route wrapper that automatically logs all API routes
 * This can be used to wrap any route handler
 */
export function withGlobalFlowLogging<T extends NextRequest>(
  handler: (request: T, flowId: string) => Promise<NextResponse>
) {
  return async (request: T): Promise<NextResponse> => {
    const route = request.nextUrl.pathname;
    const method = request.method;
    const flowId = startFlow(route, method, request);

    try {
      // Log route hit with full context
      logStep(
        flowId,
        "ROUTE",
        `Route hit: ${method} ${route}`,
        "success",
        {
          route,
          method,
          ip:
            request.headers.get("x-forwarded-for") ||
            request.headers.get("x-real-ip") ||
            "unknown",
          userAgent: request.headers.get("user-agent") || "unknown",
          referer: request.headers.get("referer") || undefined,
          contentType: request.headers.get("content-type") || undefined,
        }
      );

      // Execute handler
      const response = await handler(request, flowId);

      // Log response
      logStep(
        flowId,
        "ROUTE",
        `Response: ${response.status} ${response.statusText || ""}`,
        response.status >= 400 ? "failure" : "success",
        {
          statusCode: response.status,
          statusText: response.statusText,
          contentType: response.headers.get("content-type") || undefined,
        }
      );

      endFlow(flowId, response.status >= 400 ? "failure" : "success");
      return response;
    } catch (error) {
      // Log error
      logStep(
        flowId,
        "ERROR",
        `Route error: ${error instanceof Error ? error.message : String(error)}`,
        "failure",
        undefined,
        error
      );

      endFlow(flowId, "failure");
      throw error;
    }
  };
}

/**
 * Wrap route handlers that don't need validation
 */
export function wrapRoute(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return withGlobalFlowLogging(handler);
}

/**
 * Wrap route handlers with validation
 */
export function wrapRouteWithValidation<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return withGlobalFlowLogging(async (request: NextRequest, flowId: string) => {
    // Log validation start
    logStep(flowId, "VALIDATION", "Starting request validation", "pending");

    const method = request.method;
    let body: unknown = null;

    if (["POST", "PUT", "PATCH"].includes(method)) {
      try {
        body = await request.json();
        logStep(flowId, "VALIDATION", "Request body parsed", "success", {
          bodySize: JSON.stringify(body).length,
        });
      } catch (parseError) {
        logStep(
          flowId,
          "VALIDATION",
          "Failed to parse JSON body",
          "failure",
          undefined,
          parseError
        );
        return NextResponse.json(
          { error: "Invalid JSON in request body" },
          { status: 400 }
        );
      }

      try {
        const { validateRequest } = await import("./validation");
        const validatedData = await validateRequest(schema, body);
        logStep(flowId, "VALIDATION", "Request validation successful", "success", {
          validatedFields: Object.keys(validatedData),
        });
        return handler(request, validatedData, flowId);
      } catch (validationError: any) {
        logStep(
          flowId,
          "VALIDATION",
          `Validation failed: ${validationError.message || "Invalid input"}`,
          "failure",
          { validationError: validationError.details },
          validationError
        );

        if (validationError.name === "ValidationError") {
          const errorMessages = validationError.details
            ? validationError.details.map((d: any) => d.message).join(", ")
            : validationError.message;

          return NextResponse.json(
            {
              error: errorMessages || "Validation failed",
              details: validationError.details || [],
            },
            { status: 400 }
          );
        }

        throw validationError;
      }
    } else {
      // For GET, DELETE, etc., validate query params
      const url = new URL(request.url);
      const queryParams: Record<string, string> = {};
      url.searchParams.forEach((value, key) => {
        queryParams[key] = value;
      });

      if (Object.keys(queryParams).length > 0) {
        try {
          const { validateRequest } = await import("./validation");
          const validatedData = await validateRequest(schema, queryParams);
          logStep(flowId, "VALIDATION", "Query parameters validated", "success", {
            validatedFields: Object.keys(validatedData),
          });
          return handler(request, validatedData, flowId);
        } catch (validationError: any) {
          logStep(
            flowId,
            "VALIDATION",
            `Query validation failed: ${validationError.message || "Invalid query parameters"}`,
            "failure",
            undefined,
            validationError
          );

          if (validationError.name === "ValidationError") {
            const errorMessages = validationError.details
              ? validationError.details.map((d: any) => d.message).join(", ")
              : validationError.message;

            return NextResponse.json(
              {
                error: errorMessages || "Validation failed",
                details: validationError.details || [],
              },
              { status: 400 }
            );
          }

          throw validationError;
        }
      } else {
        return handler(request, {} as T, flowId);
      }
    }
  });
}

/**
 * Get current flow ID from context (for use in nested functions)
 */
export function getCurrentFlowId(): string | undefined {
  // Try to get from AsyncLocalStorage or context if available
  // For now, we'll need to pass flowId explicitly
  return undefined;
}

