/**
 * Route Flow Middleware
 * Automatically wraps API routes to track every step in the flow
 */

import { NextRequest, NextResponse } from "next/server";
import { startFlow, endFlow, logRouteHit, logStep } from "./flowLogger";

/**
 * Wrap API route handler with automatic flow tracking
 */
export function withFlowTracking<T extends NextRequest>(
  handler: (request: T, flowId: string) => Promise<NextResponse>
) {
  return async (request: T): Promise<NextResponse> => {
    const route = request.nextUrl.pathname;
    const method = request.method;
    const flowId = startFlow(route, method, request);

    try {
      // Log route hit
      logRouteHit(flowId, route, method, request);

      // Execute handler with flowId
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

      // Re-throw to let Next.js handle it
      throw error;
    }
  };
}

/**
 * Enhanced validation wrapper with flow tracking
 */
export function withValidationAndFlow<T = any>(
  schema: any, // Joi schema
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const route = request.nextUrl.pathname;
    const method = request.method;
    const flowId = startFlow(route, method, request);

    try {
      // Log route hit
      logRouteHit(flowId, route, method, request);

      // Validate request
      logStep(flowId, "VALIDATION", "Starting request validation", "pending");

      let body: unknown = null;

      if (["POST", "PUT", "PATCH"].includes(method)) {
        try {
          body = await request.json();
          logStep(
            flowId,
            "VALIDATION",
            "Request body parsed",
            "success",
            { bodySize: JSON.stringify(body).length }
          );
        } catch (parseError) {
          logStep(
            flowId,
            "VALIDATION",
            "Failed to parse JSON body",
            "failure",
            undefined,
            parseError
          );
          endFlow(flowId, "failure");
          return NextResponse.json(
            { error: "Invalid JSON in request body" },
            { status: 400 }
          );
        }

        // Validate the request body
        try {
          const { validateRequest } = await import("./validation");
          const validatedData = await validateRequest(schema, body);
          
          logStep(
            flowId,
            "VALIDATION",
            "Request validation successful",
            "success",
            { validatedFields: Object.keys(validatedData) }
          );

          // Pass validated data to handler with flowId
          const response = await handler(request, validatedData, flowId);

          // Log response
          logStep(
            flowId,
            "ROUTE",
            `Response: ${response.status} ${response.statusText || ""}`,
            response.status >= 400 ? "failure" : "success",
            {
              statusCode: response.status,
              statusText: response.statusText,
            }
          );

          endFlow(flowId, response.status >= 400 ? "failure" : "success");
          return response;
        } catch (validationError: any) {
          logStep(
            flowId,
            "VALIDATION",
            `Validation failed: ${validationError.message || "Invalid input"}`,
            "failure",
            { validationError: validationError.details },
            validationError
          );

          endFlow(flowId, "failure");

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
            
            logStep(
              flowId,
              "VALIDATION",
              "Query parameters validated",
              "success",
              { validatedFields: Object.keys(validatedData) }
            );

            const response = await handler(request, validatedData, flowId);

            logStep(
              flowId,
              "ROUTE",
              `Response: ${response.status} ${response.statusText || ""}`,
              response.status >= 400 ? "failure" : "success",
              {
                statusCode: response.status,
                statusText: response.statusText,
              }
            );

            endFlow(flowId, response.status >= 400 ? "failure" : "success");
            return response;
          } catch (validationError: any) {
            logStep(
              flowId,
              "VALIDATION",
              `Query validation failed: ${validationError.message || "Invalid query parameters"}`,
              "failure",
              undefined,
              validationError
            );

            endFlow(flowId, "failure");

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
          // No query params, just call handler
          const response = await handler(request, {} as T, flowId);

          logStep(
            flowId,
            "ROUTE",
            `Response: ${response.status} ${response.statusText || ""}`,
            response.status >= 400 ? "failure" : "success",
            {
              statusCode: response.status,
              statusText: response.statusText,
            }
          );

          endFlow(flowId, response.status >= 400 ? "failure" : "success");
          return response;
        }
      }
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

      // Re-throw to let Next.js handle it
      throw error;
    }
  };
}

