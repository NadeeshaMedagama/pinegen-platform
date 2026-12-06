import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { parse } from "cookie";

async function getUserFromAuthToken(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  if (!token) return null;
  const { db } = await connectToDatabase();
  return await db.collection("customers").findOne({ token });
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromAuthToken(request);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthenticated" },
        { status: 401 }
      );
    }

    const emailUnsubscribed = user.emailUnsubscribed === true;
    return NextResponse.json({
      email: user.email,
      receiveEmailsOnUpdates: !emailUnsubscribed,
      emailUnsubscribed,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromAuthToken(request);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthenticated" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const receiveEmailsOnUpdates = body?.receiveEmailsOnUpdates;
    if (typeof receiveEmailsOnUpdates !== "boolean") {
      return NextResponse.json(
        { error: "receiveEmailsOnUpdates must be boolean" },
        { status: 400 }
      );
    }

    const emailUnsubscribed = !receiveEmailsOnUpdates;
    const { db } = await connectToDatabase();
    await db.collection("customers").updateOne(
      { _id: user._id },
      {
        $set: {
          emailUnsubscribed,
          ...(emailUnsubscribed ? { emailUnsubscribedAt: new Date() } : {}),
          ...(emailUnsubscribed ? {} : { emailUnsubscribedAt: null }),
          updatedAt: new Date().toISOString(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      email: user.email,
      receiveEmailsOnUpdates,
      emailUnsubscribed,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

