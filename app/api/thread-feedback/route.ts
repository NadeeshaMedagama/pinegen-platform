import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { parse } from "cookie";

const COLLECTION_NAME = "thread_feedback";

// ---------------------------------------------------------------------------
// Resolve the authenticated user's email from the auth_token cookie
// ---------------------------------------------------------------------------
async function resolveEmailFromCookie(request: NextRequest): Promise<string | null> {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  if (!token) return null;

  const { db } = await connectToDatabase();
  const user = await db.collection("customers").findOne({ token });
  return user?.email ? String(user.email) : null;
}

// ---------------------------------------------------------------------------
// GET  /api/thread-feedback?thread_id=...
// Returns the prompts array for a specific thread belonging to the caller.
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const thread_id = searchParams.get("thread_id");

    if (!thread_id) {
      return NextResponse.json({ error: "thread_id is required" }, { status: 400 });
    }

    const email = await resolveEmailFromCookie(request);
    if (!email) {
      // Unauthenticated – return empty so the UI stays in default state
      return NextResponse.json({ prompts: [] });
    }

    const { db } = await connectToDatabase();

    // Find the user document and extract only the matching thread
    const doc = await db.collection(COLLECTION_NAME).findOne(
      { email, "threads.thread_id": thread_id },
      { projection: { "threads.$": 1, _id: 0 } }
    );

    const thread = doc?.threads?.[0];
    return NextResponse.json({ prompts: thread?.prompts ?? [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error in GET /api/thread-feedback:", message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// POST /api/thread-feedback
// Body: { thread_id, message_index, action_type, message_id, timestamp }
// action_type: 'up' | 'down'  → submit/update rating
// action_type: 'none' | null  → undo / remove rating
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const email = await resolveEmailFromCookie(request);
    if (!email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      thread_id,
      message_index,
      action_type,
      message_id,
      timestamp,
    } = body;

    // ── Validation ────────────────────────────────────────────────────────
    if (typeof thread_id !== "string" || thread_id.trim() === "") {
      return NextResponse.json({ error: "thread_id is required and must be a string" }, { status: 400 });
    }
    if (message_id !== undefined && message_id !== null && typeof message_id !== "string") {
      return NextResponse.json({ error: "message_id must be a string if provided" }, { status: 400 });
    }
    if (typeof timestamp !== "string" || timestamp.trim() === "") {
      return NextResponse.json({ error: "timestamp is required and must be a string" }, { status: 400 });
    }
    if (typeof action_type !== "string" || !["up", "down", "none"].includes(action_type)) {
      return NextResponse.json(
        { error: "action_type must be 'up', 'down', or 'none'" },
        { status: 400 }
      );
    }

    const { db } = await connectToDatabase();
    const now = new Date();

    const promptMatchField = (message_id && typeof message_id === 'string' && message_id.trim() !== '')
      ? { message_id }
      : { timestamp };

    // ── UNDO path (action_type === 'none') ────────────────────────
    if (action_type === "none") {
      // Step 1: Pull the matching prompt from threads.$.prompts
      const afterPullPrompt = await db.collection(COLLECTION_NAME).findOneAndUpdate(
        { email, "threads.thread_id": thread_id },
        { $pull: { "threads.$.prompts": promptMatchField } } as any,
        { returnDocument: "after" }
      );

      if (!afterPullPrompt) {
        // Document or thread didn't exist – nothing to undo
        return NextResponse.json({ success: true, removed: false });
      }

      const thread = (afterPullPrompt.threads as any[])?.find(
        (t: any) => t.thread_id === thread_id
      );

      // Step 2: If prompts is now empty, pull the entire thread entry
      if (thread && Array.isArray(thread.prompts) && thread.prompts.length === 0) {
        const afterPullThread = await db.collection(COLLECTION_NAME).findOneAndUpdate(
          { email },
          { $pull: { threads: { thread_id } } } as any,
          { returnDocument: "after" }
        );

        // Step 3: If threads array itself is now empty, delete the whole document
        if (
          afterPullThread &&
          Array.isArray(afterPullThread.threads) &&
          afterPullThread.threads.length === 0
        ) {
          await db.collection(COLLECTION_NAME).deleteOne({ email });
        }
      }

      return NextResponse.json({ success: true, removed: true });
    }

    // ── SUBMIT path (action_type === 'up' | 'down') ──────────────────────

    // Try to update an existing prompt entry inside an existing thread
    const updateExistingPrompt = await db.collection(COLLECTION_NAME).updateOne(
      {
        email,
        threads: {
          $elemMatch: {
            thread_id: thread_id,
            prompts: { $elemMatch: promptMatchField }
          }
        }
      },
      {
        $set: {
          "threads.$[thread].prompts.$[prompt].action_type": action_type,
          "threads.$[thread].prompts.$[prompt].updated_at": now,
        },
      },
      {
        arrayFilters: [
          { "thread.thread_id": thread_id },
          promptMatchField.message_id
            ? { "prompt.message_id": promptMatchField.message_id }
            : { "prompt.timestamp": promptMatchField.timestamp }
        ],
      }
    );

    if (updateExistingPrompt.matchedCount > 0) {
      // Prompt existed and was updated
      return NextResponse.json({ success: true });
    }

    // Prompt doesn't exist yet – push a new prompt into an existing thread
    const newPrompt = {
      message_index,
      action_type,
      message_id: message_id ?? null,
      timestamp,
      created_at: now,
      updated_at: now,
    };

    const pushToExistingThread = await db.collection(COLLECTION_NAME).updateOne(
      { email, "threads.thread_id": thread_id },
      { $push: { "threads.$.prompts": newPrompt } } as any
    );

    if (pushToExistingThread.matchedCount > 0) {
      // Thread existed; new prompt appended
      return NextResponse.json({ success: true });
    }

    // Thread doesn't exist yet – create the user document or push a new thread
    await db.collection(COLLECTION_NAME).updateOne(
      { email },
      {
        $setOnInsert: { email, created_at: now },
        $push: {
          threads: {
            thread_id,
            prompts: [newPrompt],
          },
        } as any,
      },
      { upsert: true }
    );

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error in POST /api/thread-feedback:", message);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
