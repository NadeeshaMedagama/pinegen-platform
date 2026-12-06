import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";

/**
 * Receives stop-event outcomes from the client and logs them server-side.
 * No console logging; uses serverLogger only.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      threadId,
      status,
      statusCode,
      errorMessage,
      activeChatId,
    } = body as {
      threadId?: string;
      status?: string;
      statusCode?: number;
      errorMessage?: string;
      activeChatId?: string;
    };

    const context = {
      module: "event-stop",
      threadId: threadId ?? null,
      activeChatId: activeChatId ?? null,
      statusCode: statusCode ?? null,
      errorMessage: errorMessage ?? null,
    };

    switch (status) {
      case "success":
        await serverLogger.info(
          "Event stop: backend acknowledged stop",
          context,
          request
        );
        break;
      case "not_found":
        await serverLogger.info(
          "Event stop: no running task (404) – task may not be registered or already completed",
          context,
          request
        );
        break;
      case "backend_error":
        await serverLogger.warn(
          `Event stop: backend returned error (HTTP ${statusCode ?? "unknown"})`,
          context,
          request
        );
        break;
      case "timeout":
        await serverLogger.warn(
          "Event stop: request to backend timed out",
          context,
          request
        );
        break;
      case "network_error":
        await serverLogger.warn(
          "Event stop: network or request error",
          { ...context, errorMessage: errorMessage ?? "unknown" },
          request
        );
        break;
      case "skipped":
        await serverLogger.info(
          "Event stop: skipped (no threadId or apiUrl)",
          context,
          request
        );
        break;
      case "error":
        await serverLogger.error(
          "Event stop: unexpected error in stopBackend",
          errorMessage ? new Error(errorMessage) : undefined,
          context,
          request
        );
        break;
      default:
        await serverLogger.info(
          "Event stop: unknown status",
          { ...context, status },
          request
        );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    try {
      await serverLogger.error(
        "Event stop-log API failed",
        err instanceof Error ? err : new Error(String(err)),
        {},
        request
      );
    } catch {
      // ignore
    }
    return NextResponse.json(
      { success: false, error: "Failed to process log" },
      { status: 500 }
    );
  }
}
