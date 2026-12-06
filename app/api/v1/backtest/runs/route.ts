import { NextRequest, NextResponse } from "next/server";
import getConfig from "@/app/utils/config";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const messageId = searchParams.get("message_id");
  const limit = searchParams.get("limit") || "50";
  const offset = searchParams.get("offset") || "0";

  if (!messageId) {
    return NextResponse.json(
      { success: false, detail: "message_id query parameter is required" },
      { status: 400 }
    );
  }

  const backendUrl = getConfig().BACKEND_URL;
  if (!backendUrl) {
    return NextResponse.json({ success: true, data: [] });
  }

  try {
    const upstreamUrl = `${backendUrl.replace(/\/$/, "")}/api/v1/backtest/runs?message_id=${encodeURIComponent(
      messageId
    )}&limit=${limit}&offset=${offset}`;

    const res = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(request.headers.get("authorization")
          ? { Authorization: request.headers.get("authorization")! }
          : {}),
      },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json(err, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, detail: error.message || "Failed to reach runs endpoint" },
      { status: 502 }
    );
  }
}
