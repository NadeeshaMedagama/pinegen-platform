import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { SupportNotificationService } from "@/lib/supportNotificationService";
import { withValidation } from "@/lib/validation";
import { supportChatPostSchema } from "@/lib/validation-schemas";
import { serverLogger } from "@/lib/serverLogger";
import { findKnowledgeAnswer } from "@/lib/supportKnowledgeService";

function getUTCTimeString() {
  return new Date().toISOString();
}

// Helper function to get user email by userId
async function getUserEmailByUserId(db: any, userId: string) {
  try {
    const user = await db
      .collection("customers")
      .findOne({ _id: new ObjectId(userId) }, { projection: { email: 1 } });
    return user?.email || null;
  } catch (error) {
    await serverLogger.error(
      "[Support Chat] Error getting user email by userId",
      error instanceof Error ? error : new Error(String(error)),
      { userId, module: "support-chat" },
      undefined
    );
    return null;
  }
}

// Helper function to link anonymous chat to verified user
async function linkAnonymousChatToUser(
  db: any,
  anonId: string,
  email: string,
  userId: string | null = null
) {
  try {
    // Find any existing anonymous chat sessions for this anonId
    const anonymousChat = await db
      .collection("supportChats")
      .findOne({ anonId });
    if (anonymousChat) {
      // Update the chat session to link it to the verified user
      await db.collection("supportChats").updateOne(
        { anonId },
        {
          $set: {
            email: email,
            userId: userId, // Always set userId
            userType: "verified",
            updatedAt: getUTCTimeString(),
          },
          $unset: { anonId: "" }, // Remove the anonId since user is now verified
        }
      );
      return true;
    }
  } catch (error) {
    await serverLogger.error(
      "[Support Chat] Error linking anonymous chat to user",
      error instanceof Error ? error : new Error(String(error)),
      { anonId, email, userId, module: "support-chat" },
      undefined
    );
    // Don't throw error - this is not critical for registration
  }
  return false;
}

async function handleSupportChatPost(
  request: NextRequest,
  validatedData: {
    text?: string;
    message?: string;
    email?: string;
    userId?: string;
    anonId?: string;
    from?: string;
    userType?: string;
  }
) {
  // Support both 'text' and 'message' fields
  const text = validatedData.text || validatedData.message;
  const initialEmail = validatedData.email;
  const userId = validatedData.userId;
  const anonId = validatedData.anonId;
  const from = validatedData.from || "user";

  // Extracted values validated

  if (!text) {
    await serverLogger.warn(
      "[Support Chat] POST validation: message text required",
      { module: "support-chat" },
      request
    );
    return NextResponse.json(
      { error: "Message text is required" },
      { status: 400 }
    );
  }

  if (!initialEmail && !userId && !anonId) {
    await serverLogger.warn(
      "[Support Chat] POST validation: email, userId, or anonId required",
      { module: "support-chat" },
      request
    );
    return NextResponse.json(
      { error: "Either email, userId, or anonId is required" },
      { status: 400 }
    );
  }

  let email = initialEmail; // Make email mutable

  const { db } = await connectToDatabase();
  const now = getUTCTimeString();

  // Determine query and userType (priority: email > userId > anonId)
  let query, userType;
  if (email) {
    query = { email };
    userType = "verified";
  } else if (userId) {
    query = { userId };
    userType = "verified";
  } else {
    query = { anonId };
    userType = "anonymous";
  }

  // Check if there's an existing chat session that needs to be linked
  if (email && anonId) {
    // For verified users, ALWAYS check if there's an anonymous chat that should be linked
    const anonymousChat = await db
      .collection("supportChats")
      .findOne({ anonId });
    if (anonymousChat) {
      // Link the anonymous chat to the verified user
      await linkAnonymousChatToUser(db, anonId, email, userId);
      // Update query to use email since we just linked it
      query = { email };
    }
  }

  // Ensure existing chats have userId stored (migration for existing data)
  if (email && userId) {
    const existingChat = await db.collection("supportChats").findOne({ email });
    if (existingChat && !existingChat.userId) {
      // Migrating existing chat to include userId
      await db
        .collection("supportChats")
        .updateOne({ email }, { $set: { userId: userId } });
    }
  }

  // Handle logout scenario: if user has userId but no email, find chat by userId
  if ((!email || email === null) && userId) {
    // First, try to get user email from database
    const userEmail = await getUserEmailByUserId(db, userId);
    if (userEmail) {
      email = userEmail; // Set email for the new chat record
    }

    const existingChat = await db
      .collection("supportChats")
      .findOne({ userId });
    if (existingChat) {
      // Use userId for query since user is logged out
      query = { userId };
      // Found existing chat for logged out user
    } else {
      // Try to find chat by email (in case userId wasn't stored properly)
      const emailChat = await db
        .collection("supportChats")
        .findOne({ email: { $exists: true, $ne: null } });
      if (emailChat) {
        // Don't update existing chat with different userId - create new chat instead
        query = { userId };
      } else {
        // No existing chat found - create new chat record for logged out user
        query = { userId };
      }
    }
  }

  // Upsert the chat record

  // Additional safety check: ensure we're not cross-contaminating user records
  if (userId && query.userId && query.userId !== userId) {
    await serverLogger.error(
      "[Support Chat] CRITICAL: Query userId doesn't match current userId; creating new chat instead",
      new Error("UserId mismatch"),
      { queryUserId: query.userId, currentUserId: userId, module: "support-chat" },
      request
    );
    query = { userId };
  }

  const messageData = {
    from,
    text: text,
    createdAt: now,
    ...(from === "user" && { hasUnread: true }), // Only user messages get hasUnread flag
  };

  // Creating message with validated data

  const update = {
    $setOnInsert: {
      userType,
      email: email || null,
      userId: userId || null,
      anonId: anonId || null,
      createdAt: now,
    },
    $set: {
      updatedAt: now,
      // Set thread-level hasUnread to true if this is a user message
      ...(from === "user" && { hasUnread: true }),
    },
    $push: {
      messages: messageData,
    },
  };

  const result = await db
    .collection("supportChats")
    .updateOne(query, update as any, { upsert: true });

  // Send email notification for new user messages
  if (from === "user") {
    try {
      await SupportNotificationService.sendNewMessageNotification({
        userEmail: email || "Anonymous User",
        userName: undefined, // Can be enhanced to fetch user name from database
        message: text,
        userType: userType as "verified" | "anonymous",
        timestamp: now,
        userId: userId || undefined,
        anonId: anonId || undefined,
      });
    } catch (notificationError) {
      await serverLogger.error(
        "[Support Chat] Failed to send support notification",
        notificationError instanceof Error ? notificationError : new Error(String(notificationError)),
        { email: email || "anonymous", module: "support-chat" },
        request
      );
    }
  }

  // Send automated bot response
  if (from === "user") {
    try {
      // Check if this chat already has an automated bot message OR if one is already scheduled
      const existingChat = await db.collection("supportChats").findOne(query);
      const hasBotMessage = existingChat?.messages?.some(
        (msg: any) =>
          msg.from === "bot" &&
          msg.text?.includes("Thank you for contacting us") // Check if bot has already messaged
      );
      const isScheduled = existingChat?.automatedResponseScheduled === true;
      const isAlreadySent = existingChat?.automatedResponseSent === true;

      // Only send automated message if it hasn't been sent before AND not already scheduled
      if (!hasBotMessage && !isScheduled && !isAlreadySent) {

        // Mark as scheduled immediately to prevent duplicate scheduling
        await db.collection("supportChats").updateOne(query, {
          $set: { automatedResponseScheduled: true },
        } as any);

        // Delay the bot message slightly (3 seconds for natural response feel)
        setTimeout(async () => {
          try {
            // Query knowledge base uploaded from Excel (stored in PostgreSQL/Supabase)
            const knowledgeAnswer = await findKnowledgeAnswer(text);

            const automatedResponse =
              knowledgeAnswer ||
              "Thank you for contacting us! One of our agents will get back to you soon.";

            const automatedMessageData = {
              from: "bot",
              text: automatedResponse,
              createdAt: getUTCTimeString(),
            };

            await db.collection("supportChats").updateOne(query, {
              $push: { messages: automatedMessageData },
              $set: {
                updatedAt: getUTCTimeString(),
                automatedResponseSent: true, // Mark as sent
              },
            } as any);

            // Automated bot response sent to user
          } catch (delayedBotError) {
            await serverLogger.error(
              "[Support Chat] Failed to send delayed bot response",
              delayedBotError instanceof Error ? delayedBotError : new Error(String(delayedBotError)),
              { module: "support-chat" },
              undefined
            );
          }
        }, 3 * 1000); // 3 seconds in milliseconds

      }
    } catch (botError) {
      await serverLogger.error(
        "[Support Chat] Failed to schedule automated bot response",
        botError instanceof Error ? botError : new Error(String(botError)),
        { module: "support-chat" },
        request
      );
    }
  }

  // Log support chat message for customer support (terminal + MongoDB view-logs)
  await serverLogger.info(
    "[Support Chat] New message",
    {
      module: "support-chat",
      from,
      userType,
      email: email || undefined,
      userId: userId || undefined,
      anonId: anonId || undefined,
      textPreview: text.length > 80 ? text.slice(0, 80) + "…" : text,
    },
    request
  );

  return NextResponse.json({ success: true });
}

export const POST = withValidation(
  supportChatPostSchema,
  handleSupportChatPost
);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");
  const userId = searchParams.get("userId");
  const anonId = searchParams.get("anonId");

  // GET /api/support-chat - Processing query

  if (!email && !userId && !anonId) {
    await serverLogger.warn(
      "[Support Chat] GET missing identifier",
      { module: "support-chat" },
      request
    );
    return NextResponse.json({ error: "Missing identifier" }, { status: 400 });
  }

  const { db } = await connectToDatabase();

  // Determine query (priority: email > userId > anonId)
  let query;
  if (email) {
    query = { email };
  } else if (userId) {
    query = { userId };
  } else {
    query = { anonId };
  }

  const chat = await db.collection("supportChats").findOne(query);

  // Log support chat fetch for customer support (terminal + MongoDB view-logs)
  await serverLogger.info(
    "[Support Chat] Chat fetched",
    {
      module: "support-chat",
      by: email ? "email" : userId ? "userId" : "anonId",
      messageCount: chat?.messages?.length ?? 0,
    },
    request
  );

  // Note: Do not mark as read here - only mark as read when admin explicitly opens the thread

  return NextResponse.json({ messages: chat?.messages || [] });
}
