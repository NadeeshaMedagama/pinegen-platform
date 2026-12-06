import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";

/**
 * API endpoint to receive logs from the generate page (client-side)
 * All logs are written to server files and terminal using serverLogger
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
    const {
      level = "info",
      message,
      context = {},
      category = "generate-page",
    } = body as {
      level?: string;
      message?: string;
      context?: Record<string, unknown>;
      category?: string;
    };

    // Extract request metadata
    const ip =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = request.headers.get("user-agent") || "unknown";
    const url = request.url || "";

    // Build enhanced context with request metadata
    const enhancedContext = {
      ...context,
      ip,
      userAgent,
      url,
      category,
      source: "generate-page",
      timestamp: new Date().toISOString(),
    };

    // Log based on level using serverLogger
    switch (level.toLowerCase()) {
      case "error":
        await serverLogger.error(
          message || "Unknown error from generate page",
          context.error
            ? context.error instanceof Error
              ? context.error
              : new Error(String(context.error))
            : undefined,
          enhancedContext,
          request
        );
        break;
      case "warn":
      case "warning":
        await serverLogger.warn(message || "Warning from generate page", enhancedContext, request);
        break;
      case "debug":
        await serverLogger.debug(message || "Debug from generate page", enhancedContext, request);
        break;
      case "info":
      default:
        await serverLogger.info(message || "Info from generate page", enhancedContext, request);
        break;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    // Even if logging fails, try to log the failure
    try {
      await serverLogger.error(
        "Failed to process generate page log",
        error instanceof Error ? error : new Error(String(error)),
        { originalBody: body },
        request
      );
    } catch {
      // If even error logging fails, silently fail
    }
    return NextResponse.json(
      { success: false, error: "Failed to process log" },
      { status: 500 }
    );
  }
}

