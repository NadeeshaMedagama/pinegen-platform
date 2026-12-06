import { NextRequest, NextResponse } from "next/server";
import { handleTrialGeneration, TrialLogData } from "@/lib/trial-logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const threadId = body.threadId || body.thread_id;
    const prompt = body.prompt || body.user_prompt || "";
    const responseType = body.responseType || body.type || "Generate";
    const generatedCode = body.generatedCode || body.code || "";
    const explanation = body.explanation || "";
    const credits = body.credits !== undefined ? Number(body.credits) : 0.05;
    const stopped = Boolean(body.stopped);
    const deviceId =
      body.deviceId ||
      req.headers.get("x-trial-device-id") ||
      undefined;

    const logData: TrialLogData = {
      threadId,
      deviceId,
      prompt,
      responseType,
      generatedCode,
      explanation,
      credits,
      stopped,
    };

    await handleTrialGeneration(req, logData);

    return NextResponse.json({
      success: true,
      threadId,
      prompt,
      generatedCode,
      explanation,
    });
  } catch (error: any) {
    console.error("Error in /api/trial route:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process trial request" },
      { status: 500 }
    );
  }
}
