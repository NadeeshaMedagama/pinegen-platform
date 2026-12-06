/**
 * API endpoint for logging chat debug information server-side
 * Receives debug info from client and logs it to the server-side logger
 */

import { NextRequest, NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      chatUserId,
      anonChatId,
      userEmail,
      userId,
      anonId,
      event,
      message,
      error: errorMessage,
    } = body;

    // Handle audio analysis events
    if (event) {
      if (event === "audio_analysis_error") {
        await serverLogger.error(
          message || "Audio analysis error",
          errorMessage ? new Error(errorMessage) : undefined,
          { module: "chat", event },
          request
        );
      } else if (event === "audio_analysis_stopped") {
        await serverLogger.info(
          "Audio analysis stopped",
          { module: "chat", event },
          request
        );
      } else {
        await serverLogger.info(
          message || `Chat event: ${event}`,
          { module: "chat", event },
          request
        );
      }
    } else {
      // Log chat debug info server-side (use info level so it shows in production)
      await serverLogger.info(
        "Chat debug info",
        {
          module: "chat",
          chatUserId,
          anonChatId,
          userEmail,
          userId,
          anonId,
        },
        request
      );
    }

    const response = NextResponse.json({ success: true });
    const { logApiResponse } = await import("@/lib/apiLogger");
    await logApiResponse(request, 200);
    return response;
  } catch (error: any) {
    await serverLogger.error(
      "Error processing chat debug info",
      error,
      { module: "chat" },
      request
    );

    const response = NextResponse.json(
      { error: "Failed to process debug info" },
      { status: 500 }
    );
    const { logApiResponse } = await import("@/lib/apiLogger");
    await logApiResponse(request, 500);
    return response;
  }
}
