import { connectToDatabase } from "@/lib/mongodb";

export interface TrialLogData {
  threadId?: string;
  deviceId?: string;
  prompt: string;
  responseType?: string; // 'Generate' | 'Refactor' | 'Explain' | 'Consult' | 'Smalltalk'
  generatedCode?: string;
  explanation?: string;
  credits?: number;
  stopped?: boolean;
}

export async function handleTrialGeneration(req: Request, data: TrialLogData) {
  try {
    const { db } = await connectToDatabase();

    // Extract client IP address from headers
    const forwardedFor = req.headers.get("x-forwarded-for");
    const clientIp = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : req.headers.get("x-real-ip") || "127.0.0.1";

    const userAgent = req.headers.get("user-agent") || "";
    const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);

    // Save into the trialQueries collection
    await db.collection("trialQueries").insertOne({
      ip: clientIp,
      threadId:
        data.threadId ||
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`),
      deviceId: data.deviceId || null,
      prompt: data.prompt,
      responseType: data.responseType || "Generate",
      generatedCode: data.generatedCode || "",
      explanation: data.explanation || "",
      credits: Number(data.credits || 0.05),
      stopped: Boolean(data.stopped || false),
      deviceType: isMobile ? "mobile" : "desktop",
      createdAt: new Date(), // Must be a native Date object
    });
  } catch (error) {
    // Log error so it never breaks the user's trial generation flow
    console.error("Failed to log trial query:", error);
  }
}
