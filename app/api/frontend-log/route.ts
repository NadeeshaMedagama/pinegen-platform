/**
 * API endpoint for frontend application logs.
 *
 * INTENTIONALLY DOES NOT PERSIST TO DATABASE.
 * This endpoint accepts log payloads from the client (e.g. useStreaming.ts) so that
 * the frontend does not break, but it does not write to the applicationLogs
 * collection or any other database. Server and system logs must not be stored in
 * the database; use file/console logging only.
 *
 * Source of writes to applicationLogs was: Frontend -> POST /api/frontend-log -> dbLogger.
 * That path is disabled here so applicationLogs never receives new records from this app.
 */

import { NextRequest, NextResponse } from "next/server";
import { logApiResponse } from "@/lib/apiLogger";
import { serverLogger } from "@/lib/serverLogger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, level, context, timestamp } = body;

    // Validate required fields (keep contract for clients)
    if (!message) {
      const response = NextResponse.json(
        { error: "Message is required" },
        { status: 400 },
      );
      await logApiResponse(request, 400);
      return response;
    }

    const normalizedLevel =
      level === "error" || level === "warn" || level === "debug" || level === "info"
        ? level
        : "info";

    // Stream transport moved to Socket.IO logs via /api/socket-log.
    // Suppress stream-related frontend-log entries to avoid mixed signals/noise.
    const isExplicitlyKept =
      typeof message === "string" &&
      (/sending to backend/i.test(message) ||
        /request sent to backend/i.test(message));

    const isStreamNoise =
      typeof message === "string" &&
      (/\[STREAM\]/i.test(message) ||
        /\bstream\b/i.test(message) ||
        /sending to backend/i.test(message) ||
        /request sent to backend/i.test(message));

    if (isStreamNoise && !isExplicitlyKept) {
      return NextResponse.json({ success: true, skipped: "stream-noise" });
    }

    // Real-time terminal/file logging only (no DB persistence).
    // This makes socket diagnostics visible in terminal with full context.
    if (normalizedLevel === "error") {
      await serverLogger.error(
        String(message),
        undefined,
        {
          module: "frontend-log",
          source: "frontend",
          context,
          clientTimestamp: timestamp,
        },
        request,
      );
    } else if (normalizedLevel === "warn") {
      await serverLogger.warn(
        String(message),
        {
          module: "frontend-log",
          source: "frontend",
          context,
          clientTimestamp: timestamp,
        },
        request,
      );
    } else {
      await serverLogger.info(
        String(message),
        {
          module: "frontend-log",
          source: "frontend",
          context,
          clientTimestamp: timestamp,
        },
        request,
      );
    }

    // Avoid generic per-request route spam for this high-frequency endpoint.
    // Socket/frontend details are already logged above with structured context.
    const response = NextResponse.json({ success: true });
    return response;
  } catch (error: any) {
    const response = NextResponse.json(
      { error: "Failed to process frontend log" },
      { status: 500 },
    );
    await serverLogger.error(
      "[frontend-log] Failed to process frontend log request",
      error instanceof Error ? error : new Error(String(error)),
      { module: "frontend-log" },
      request,
    );
    await logApiResponse(request, 500);
    return response;
  }
}
