import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, level, context, timestamp } = body || {};

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const logContext = {
      module: "socket",
      source: "socket-client",
      context,
      clientTimestamp: timestamp,
    };

    if (level === "error") {
      await serverLogger.error(message, undefined, logContext, request);
    } else if (level === "warn") {
      await serverLogger.warn(message, logContext, request);
    } else {
      await serverLogger.info(message, logContext, request);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    await serverLogger.error(
      "[socket-log] Failed to process socket log request",
      error instanceof Error ? error : new Error(String(error)),
      { module: "socket" },
      request,
    );
    return NextResponse.json(
      { error: "Failed to process socket log" },
      { status: 500 },
    );
  }
}
