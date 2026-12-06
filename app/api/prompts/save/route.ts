import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { withValidation, commonSchemas } from "@/lib/validation";
import { getPromptCharLimit } from "@/lib/promptCharLimit";
import Joi from "joi";

const promptSaveRouteSchema = Joi.object({
  email: commonSchemas.email.optional(),
  promptInput: commonSchemas.safeString(1, 50000),
  deviceType: commonSchemas.deviceType,
});

async function handlePromptSave(
  request: NextRequest,
  validatedData: {
    email?: string;
    promptInput: string;
    deviceType?: string;
  }
) {
  try {
    const { email, promptInput, deviceType } = validatedData;

    const { db } = await connectToDatabase();
    const now = new Date();

    if (email) {
      const userPackage = await db
        .collection("userPackages")
        .findOne({ email });
      const maxPromptChars = getPromptCharLimit(userPackage?.package ?? "hobby");
      if (promptInput.length > maxPromptChars) {
        return NextResponse.json(
          {
            error: `Prompt is too long (max ${maxPromptChars.toLocaleString()} characters)`,
          },
          { status: 400 },
        );
      }
    } else if (promptInput.length > getPromptCharLimit("hobby")) {
      return NextResponse.json(
        {
          error: `Prompt is too long (max ${getPromptCharLimit("hobby").toLocaleString()} characters)`,
        },
        { status: 400 },
      );
    }

    // Get user's IP for non-authenticated users
    let userIdentifier = email;
    if (!email) {
      const forwarded = request.headers.get("x-forwarded-for");
      const ip = forwarded
        ? forwarded.split(",")[0].trim()
        : request.headers.get("x-real-ip") || "unknown";
      userIdentifier = ip;
    }

    if (!userIdentifier || userIdentifier === "unknown") {
      return NextResponse.json(
        { error: "Unable to identify user" },
        { status: 400 }
      );
    }

    // For authenticated users, save to userPackages
    if (email) {
      let userPackage = await db.collection("userPackages").findOne({ email });

      if (!userPackage) {
        // Create new userPackages document
        await db.collection("userPackages").insertOne({
          email,
          package: "hobby",
          numberOfClicks: 0,
          numberOfThreads: 0,
          numberOfLogins: 0,
          numberOfAICodeGenerations: 0,
          extraAICodeGenerations: 0,
          promptInputs: [],
          lastPromptAt: null,
          pendingPrompts: [
            {
              prompt: promptInput.trim(),
              createdAt: now,
              deviceType: deviceType || "unknown",
              status: "pending",
            },
          ],
          lastPendingPromptAt: now,
        });
      } else {
        // Update existing userPackages with pending prompt
        await db.collection("userPackages").updateOne(
          { email },
          {
            $push: {
              pendingPrompts: {
                prompt: promptInput.trim(),
                createdAt: now,
                deviceType: deviceType || "unknown",
                status: "pending",
              },
            } as any,
            $set: { lastPendingPromptAt: now },
          }
        );
      }
    } else {
      // Anonymous users: real-time only; no database persistence for tracking/log data
    }

    return NextResponse.json({
      success: true,
      message: "Prompt saved successfully",
      timestamp: now.toISOString(),
    });
  } catch (error: any) {
    console.error("Error saving prompt:", error);
    return NextResponse.json(
      {
        error: "Failed to save prompt",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

export const POST = withValidation(promptSaveRouteSchema, handlePromptSave);
