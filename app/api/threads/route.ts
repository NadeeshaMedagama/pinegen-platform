//threads API route to handle thread creation, message addition, retrieval, renaming, and deletion

import { NextRequest, NextResponse } from "next/server";
import { connectToBackendDatabase } from "@/lib/mongodb-backend";
import { ObjectId, InsertOneResult, Document } from "mongodb";
import { withValidation, validateQuery } from "@/lib/validation";
import { threadPutSchema, commonSchemas } from "@/lib/validation-schemas";
import Joi from "joi";
import { connectToDatabase } from "@/lib/mongodb";
import { parse } from "cookie";

const THREAD_LIMITS: Record<string, number> = {
  hobby: 1,
  pro: 5,
  business: 20,
  test: Number.MAX_SAFE_INTEGER,
};

// PUT: Add a message to a thread
async function handleThreadPut(request: NextRequest, validatedData: {
  threadId: string;
  query: string;
  code?: string;
  image_url?: string;
  explanation?: string;
  type?: string;
  timestamp?: string;
}) {
  try {
    const { threadId, query, code, image_url, explanation, type, timestamp } = validatedData;
    const { db } = await connectToBackendDatabase();
    const message: any = {
      query,
      code: code || "",
      image_url: image_url || "",
      explanation: explanation || "",
      type: type || "",
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    };
    const result = await db
      .collection("threads")
      .updateOne({ _id: new ObjectId(threadId) }, {
        $push: { messages: message },
      } as any);
    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }
    return NextResponse.json(
      { message: "Message added", data: message },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export const PUT = withValidation(threadPutSchema, handleThreadPut);

// GET: Get all threads for a user or a specific thread by _id
export async function GET(request: NextRequest) {
  try {
    // Validate query parameters
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");
    const threadId = searchParams.get("threadId");
    
    // Validate email if provided
    if (email) {
      const emailSchema = Joi.object({ email: commonSchemas.email });
      await validateQuery(emailSchema, { email });
    }
    
    // Validate threadId if provided
    if (threadId) {
      const threadIdSchema = Joi.object({ threadId: commonSchemas.objectId });
      await validateQuery(threadIdSchema, { threadId });
    }
    const { db } = await connectToBackendDatabase();
    if (threadId) {
      const thread = await db
        .collection("threads")
        .findOne({ _id: new ObjectId(threadId) });
      if (!thread) {
        return NextResponse.json(
          { error: "Thread not found" },
          { status: 404 }
        );
      }
      // Ownership check: ensure the requesting user owns this thread
      const requestEmail = email || await resolveEmailFromCookie(request);
      if (requestEmail && thread.email && thread.email !== requestEmail) {
        return NextResponse.json(
          { error: "Thread not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ thread }, { status: 200 });
    } else if (email) {
      // Sort threads by createdAt in descending order (newest first)
      const threads = await db
        .collection("threads")
        .find({ email })
        .sort({ createdAt: -1 })
        .toArray();
      return NextResponse.json({ threads }, { status: 200 });
    } else {
      return NextResponse.json(
        { error: "email or threadId query param required" },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: Delete a thread by threadId
async function handleThreadDelete(request: NextRequest, validatedData: {
  threadId: string;
  email: string;
}) {
  try {
    const { threadId, email } = validatedData;
    const { db } = await connectToBackendDatabase();
    const result = await db
      .collection("threads")
      .deleteOne({ _id: new ObjectId(threadId), email });
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }
    // Note: numberOfThreads decrement should be handled by backend API or userPackages API
    // This route now only manages backend database threads
    return NextResponse.json(
      { message: "Thread deleted", threadId },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function resolveEmailFromCookie(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  if (!token) return null;

  const { db } = await connectToDatabase();
  const user = await db.collection("customers").findOne({ token });
  return user?.email ? String(user.email) : null;
}

async function ensureProThreadAccess(email: string) {
  const { db } = await connectToDatabase();
  const userPackage = await db.collection("userPackages").findOne({ email });
  const plan = String(userPackage?.package ?? "hobby").toLowerCase();
  const allowed = ["pro", "business", "test"].includes(plan);
  return { allowed, plan };
}

export async function DELETE(request: NextRequest) {
  try {
    let body: any = {};
    try {
      const text = await request.text();
      body = text ? JSON.parse(text) : {};
    } catch {
      body = {};
    }

    const email = body?.email ? String(body.email) : await resolveEmailFromCookie(request);
    if (!email) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const threadId = body?.threadId ?? null;

    const threadIdSchema = Joi.object({ threadId: commonSchemas.objectId });
    await validateQuery(threadIdSchema, { threadId });

    const { allowed } = await ensureProThreadAccess(email);
    if (!allowed) {
      return NextResponse.json(
        { error: "Pro feature: thread deletion is not available on this plan." },
        { status: 403 },
      );
    }

    return await handleThreadDelete(request, {
      threadId: String(threadId),
      email,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
