import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { PACKAGE_AI_CODE_LIMITS } from "../../../config/packages";
import { withValidation } from "@/lib/validation";
import { aiGenerateSchema } from "@/lib/validation-schemas";
import { serverLogger } from "@/lib/serverLogger";
import { getPromptCharLimit } from "@/lib/promptCharLimit";

/** Subdocument stored in userPackages.promptInputs[]. */
interface PromptInputRecord {
  prompt: string;
  generatedCode: string;
  explanation: string;
  responseType: string;
  createdAt: Date;
  deviceType?: string;
  promptedAt?: string;
  repliedAt?: string;
  latencyMs?: number;
}

/**
 * Typed MongoDB update document for the userPackages collection.
 * All operator keys are optional so partial updates can be built up
 * incrementally without `any`.
 */
interface UserPackageUpdateDoc {
  $inc?: Partial<Record<string, number>>;
  $push?: { promptInputs?: PromptInputRecord };
  $set?: { lastPromptAt?: Date; [key: string]: unknown };
  $pull?: { pendingPrompts?: { prompt: string } };
}

async function handleAIGenerate(
  request: NextRequest,
  validatedData: {
    email: string;
    promptInput?: string;
    generatedCode?: string;
    finalizeUsage?: boolean;
    deviceType?: string;
    promptedAt?: string;
    repliedAt?: string;
    responseType?: string;
    explanation?: string;
  },
) {
  try {
    const {
      email,
      promptInput,
      generatedCode,
      finalizeUsage,
      deviceType,
      promptedAt,
      repliedAt,
      responseType,
      explanation,
    } = validatedData;
    const normalizedEmail = String(email).toLowerCase().trim();

    // Log code generation request
    await serverLogger.businessEvent(
      "AI code generation request",
      {
        email,
        hasPrompt: !!promptInput,
        hasGeneratedCode: !!generatedCode,
        hasExplanation: !!explanation,
        responseType: responseType || "Generate",
        deviceType,
        promptedAt,
        repliedAt,
        latencyMs:
          promptedAt && repliedAt
            ? new Date(repliedAt).getTime() - new Date(promptedAt).getTime()
            : undefined,
      },
      request,
    );

    // test comment
    const { db } = await connectToDatabase();
    const now = new Date();
    let userPackage = await db
      .collection("userPackages")
      .findOne({ email: normalizedEmail });

    const packageForPromptLimit = userPackage?.package ?? "hobby";
    if (promptInput) {
      const maxPromptChars = getPromptCharLimit(packageForPromptLimit);
      if (promptInput.length > maxPromptChars) {
        return NextResponse.json(
          {
            error: `Prompt is too long (max ${maxPromptChars.toLocaleString()} characters)`,
          },
          { status: 400 },
        );
      }
    }

    if (!userPackage) {
      await serverLogger.info(
        "AI Generate: Creating userPackages for new user",
        {
          email,
        },
        request,
      );

      // Create a new userPackages document for this user
      await db.collection("userPackages").insertOne({
        email: normalizedEmail,
        package: "hobby",
        numberOfClicks: 0,
        numberOfThreads: 0,
        numberOfLogins: 0,
        numberOfAICodeGenerations: 0,
        extraAICodeGenerations: 0,
        extraAICodeGenerationsSpent: 0,
        promptInputs:
          promptInput && (generatedCode || explanation)
            ? [
                {
                  prompt: promptInput,
                  generatedCode: generatedCode || "",
                  explanation: explanation || "",
                  responseType: responseType || "Generate",
                  createdAt: now,
                  deviceType,
                  promptedAt,
                  repliedAt,
                  latencyMs:
                    promptedAt && repliedAt
                      ? new Date(repliedAt).getTime() -
                        new Date(promptedAt).getTime()
                      : undefined,
                },
              ]
            : [],
        lastPromptAt:
          promptInput && (generatedCode || explanation) ? now : null,
      });
      userPackage = await db
        .collection("userPackages")
        .findOne({ email: normalizedEmail });
    }
    const packageType = userPackage.package || "hobby";
    const limit = PACKAGE_AI_CODE_LIMITS[packageType] || 5;

    await serverLogger.info(
      "AI Generate: Checking user package and limits",
      {
        email,
        packageType,
        limit,
        currentGenerations: userPackage.numberOfAICodeGenerations || 0,
        extraGenerations: userPackage.extraAICodeGenerations || 0,
      },
      request,
    );

    const hasGeneratedOutput =
      (generatedCode && generatedCode.trim() !== "") ||
      (explanation && explanation.trim() !== "");
    // Finalize calls should consume quota even for non-code/textual responses
    const shouldConsumeQuota =
      finalizeUsage === true
        ? !!(promptInput && promptInput.trim().length > 0) || hasGeneratedOutput
        : hasGeneratedOutput;

    // Unlimited for test package
    if (packageType === "test") {
      if (shouldConsumeQuota) {
        const update: UserPackageUpdateDoc = {};
        update["$inc"] = { numberOfAICodeGenerations: 1 };
        if (promptInput && (generatedCode || explanation)) {
          update["$push"] = {
            promptInputs: {
              prompt: promptInput,
              generatedCode: generatedCode || "",
              explanation: explanation || "",
              responseType: responseType || "Generate",
              createdAt: now,
              deviceType,
              promptedAt,
              repliedAt,
              latencyMs:
                promptedAt && repliedAt
                  ? new Date(repliedAt).getTime() -
                    new Date(promptedAt).getTime()
                  : undefined,
            },
          };
          update["$set"] = { lastPromptAt: now };
          // Remove the prompt from pendingPrompts if it exists
          update["$pull"] = { pendingPrompts: { prompt: promptInput } };
        }
        await db
          .collection("userPackages")
          .updateOne({ email: normalizedEmail }, update);
      }

      await serverLogger.businessEvent(
        "AI code generation completed - test package",
        {
          email,
          responseType: responseType || "Generate",
          hasCode: !!generatedCode,
          hasExplanation: !!explanation,
        },
        request,
      );

      return NextResponse.json({ success: true, usedExtra: false });
    }
    // Block access if not renewed (monthly/yearly)
    if (
      (packageType === "pro" || packageType === "business") &&
      userPackage?.activatedDate
    ) {
      const activated = new Date(userPackage.activatedDate);
      const billingType = userPackage.billingType || "monthly";
      const nextBilling = new Date(activated);
      if (billingType === "yearly") {
        nextBilling.setFullYear(nextBilling.getFullYear() + 1);
      } else {
        nextBilling.setMonth(nextBilling.getMonth() + 1);
      }
      if (now > nextBilling) {
        await serverLogger.warn(
          "AI Generate: Subscription expired",
          {
            email,
            packageType,
            activatedDate: userPackage.activatedDate,
            nextBilling: nextBilling.toISOString(),
            now: now.toISOString(),
          },
          request,
        );

        // Just block access, do not reset quotas here
        return NextResponse.json(
          {
            error:
              "Your subscription has expired. Please renew your plan to continue using AI code generation.",
          },
          { status: 403 },
        );
      }
    }

    // --- Yearly plan: Monthly quota reset on first use in new month ---
    if (userPackage.billingType === "yearly" && userPackage.activatedDate) {
      const now = new Date();
      const activatedDate = new Date(userPackage.activatedDate);
      const lastQuotaResetDate = userPackage.lastQuotaResetDate
        ? new Date(userPackage.lastQuotaResetDate)
        : activatedDate;
      // Calculate the start of the current quota window
      let quotaWindowStart = new Date(activatedDate);
      let iterations = 0;
      const MAX_ITERATIONS = 120; // 10 years max (120 months)
      while (quotaWindowStart <= now && iterations < MAX_ITERATIONS) {
        quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() + 1);
        iterations++;
      }
      if (iterations >= MAX_ITERATIONS) {
        // Note: This route doesn't have flowId yet, so we'll use serverLogger for now
        // TODO: Migrate this route to use flow logging
        await serverLogger.warn(
          "Quota window calculation exceeded max iterations, using current date",
          {
            module: "ai-generate",
            iterations,
          },
        );
        quotaWindowStart = new Date(now);
      } else {
        quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() - 1);
      }
      // If last reset was before the current window, reset quotas
      if (lastQuotaResetDate < quotaWindowStart) {
        await serverLogger.businessEvent(
          "AI Generate: Monthly quota reset for yearly plan",
          {
            email,
            packageType: userPackage.package,
            previousResetDate: lastQuotaResetDate.toISOString(),
            newResetDate: quotaWindowStart.toISOString(),
          },
          request,
        );

        await db.collection("userPackages").updateOne(
          { email: normalizedEmail },
          {
            $set: {
              numberOfAICodeGenerations: 0,
              numberOfThreads: 0,
              numberOfLogins: 0,
              extraAICodeGenerations: 0,
              extraAICodeGenerationsSpent: 0,
              lastQuotaResetDate: quotaWindowStart.toISOString(),
            },
          },
        );
        // Add notification for quota reset
        await db.collection("notifications").insertOne({
          email: normalizedEmail,
          type: "quota_reset",
          message: "Your monthly quota has been reset for your yearly plan.",
          createdAt: new Date().toISOString(),
          read: false,
          metadata: {
            package: userPackage.package,
            billingType: userPackage.billingType,
            resetDate: quotaWindowStart.toISOString(),
          },
        });
        if (shouldConsumeQuota) {
          const update: UserPackageUpdateDoc = {
            $inc: { numberOfAICodeGenerations: 1 },
          };
          if (promptInput && (generatedCode || explanation)) {
            update["$push"] = {
              promptInputs: {
                prompt: promptInput,
                generatedCode: generatedCode || "",
                explanation: explanation || "",
                responseType: responseType || "Generate",
                createdAt: now,
                deviceType,
                promptedAt,
                repliedAt,
                latencyMs:
                  promptedAt && repliedAt
                    ? new Date(repliedAt).getTime() -
                      new Date(promptedAt).getTime()
                    : undefined,
              },
            };
            update["$set"] = { lastPromptAt: now };
            // Remove the prompt from pendingPrompts if it exists
            update["$pull"] = { pendingPrompts: { prompt: promptInput } };
          }
          await db
            .collection("userPackages")
            .updateOne({ email: normalizedEmail }, update);
        }
        return NextResponse.json({ success: true, usedExtra: false });
      }
    }

    // Use extra generations first if available
    if (
      userPackage.extraAICodeGenerations &&
      userPackage.extraAICodeGenerations > 0
    ) {
      await serverLogger.info(
        "AI Generate: Using extra generation",
        {
          email,
          remainingExtra: userPackage.extraAICodeGenerations - 1,
        },
        request,
      );

      if (shouldConsumeQuota) {
        const update: UserPackageUpdateDoc = {
          $inc: {
            extraAICodeGenerations: -1,
            extraAICodeGenerationsSpent: 1,
          },
        };
        if (promptInput && (generatedCode || explanation)) {
          update["$push"] = {
            promptInputs: {
              prompt: promptInput,
              generatedCode: generatedCode || "",
              explanation: explanation || "",
              responseType: responseType || "Generate",
              createdAt: now,
              deviceType,
              promptedAt,
              repliedAt,
              latencyMs:
                promptedAt && repliedAt
                  ? new Date(repliedAt).getTime() -
                    new Date(promptedAt).getTime()
                  : undefined,
            },
          };
          update["$set"] = { lastPromptAt: now };
          // Remove the prompt from pendingPrompts if it exists
          update["$pull"] = { pendingPrompts: { prompt: promptInput } };
        }
        await db
          .collection("userPackages")
          .updateOne({ email: normalizedEmail }, update);

        await serverLogger.businessEvent(
          "AI code generation completed - used extra generation",
          {
            email,
            responseType: responseType || "Generate",
            remainingExtra: userPackage.extraAICodeGenerations - 1,
            latencyMs:
              promptedAt && repliedAt
                ? new Date(repliedAt).getTime() - new Date(promptedAt).getTime()
                : undefined,
          },
          request,
        );
      }
      return NextResponse.json({
        success: true,
        usedExtra: shouldConsumeQuota,
      });
    }
    // Otherwise, use base plan quota
    if (userPackage.numberOfAICodeGenerations >= limit) {
      await serverLogger.warn(
        "AI Generate: Limit reached",
        {
          email,
          packageType,
          limit,
          currentGenerations: userPackage.numberOfAICodeGenerations,
        },
        request,
      );

      const normalizedPlan = (packageType || "hobby").toLowerCase().trim();
      const isPremiumPlan = ["pro", "business", "enterprise"].includes(
        normalizedPlan,
      );

      if (!isPremiumPlan) {
        return NextResponse.json(
          {
            error:
              "Monthly AI code generation limit reached. Please wait for your next billing cycle or get extra code generations",
          },
          { status: 403 },
        );
      }
    }
    // Only increment if generatedCode or explanation is present and not empty
    if (shouldConsumeQuota) {
      const update: UserPackageUpdateDoc = {
        $inc: { numberOfAICodeGenerations: 1 },
      };
      if (promptInput && (generatedCode || explanation)) {
        update["$push"] = {
          promptInputs: {
            prompt: promptInput,
            generatedCode: generatedCode || "",
            explanation: explanation || "",
            responseType: responseType || "Generate",
            createdAt: now,
            deviceType,
            promptedAt,
            repliedAt,
            latencyMs:
              promptedAt && repliedAt
                ? new Date(repliedAt).getTime() - new Date(promptedAt).getTime()
                : undefined,
          },
        };
        update["$set"] = { lastPromptAt: now };

        // Remove the prompt from pendingPrompts if it exists
        update["$pull"] = { pendingPrompts: { prompt: promptInput } };
      }
      await db
        .collection("userPackages")
        .updateOne({ email: normalizedEmail }, update);

      await serverLogger.businessEvent(
        "AI code generation completed",
        {
          email,
          packageType,
          responseType: responseType || "Generate",
          newGenerationCount: (userPackage.numberOfAICodeGenerations || 0) + 1,
          limit,
          latencyMs:
            promptedAt && repliedAt
              ? new Date(repliedAt).getTime() - new Date(promptedAt).getTime()
              : undefined,
          hasCode: !!generatedCode,
          hasExplanation: !!explanation,
        },
        request,
      );
    }

    // For pre-check, just return success if under limit
    return NextResponse.json({ success: true, usedExtra: false });
  } catch (error: any) {
    await serverLogger.error(
      "AI Generate: Critical error",
      error,
      {
        email: validatedData?.email,
        hasPrompt: !!validatedData?.promptInput,
        hasGeneratedCode: !!validatedData?.generatedCode,
      },
      request,
    );
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const POST = withValidation(aiGenerateSchema, handleAIGenerate);
