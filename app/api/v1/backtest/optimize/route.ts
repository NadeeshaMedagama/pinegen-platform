import { NextRequest, NextResponse } from "next/server";
import getConfig from "@/app/utils/config";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { thread_id?: string; message_id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.thread_id || !body.message_id) {
    return NextResponse.json(
      { detail: "thread_id and message_id are required fields" },
      { status: 400 }
    );
  }

  const backendUrl = getConfig().BACKEND_URL;
  if (!backendUrl) {
    // If no backend configured in dev environment, return an upstream unavailable response
    return NextResponse.json(
      { detail: "Optimizer upstream backend URL is not configured." },
      { status: 503 }
    );
  }

  try {
    const upstreamUrl = `${backendUrl.replace(/\/$/, "")}/api/v1/backtest/optimize`;

    const upstreamResponse = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        ...(request.headers.get("authorization")
          ? { Authorization: request.headers.get("authorization")! }
          : {}),
      },
      body: JSON.stringify(body),
    });

    if (!upstreamResponse.ok) {
      const err = await upstreamResponse.json().catch(() => ({}));
      return NextResponse.json(
        err || { detail: `Upstream error ${upstreamResponse.status}` },
        { status: upstreamResponse.status }
      );
    }

    if (!upstreamResponse.body) {
      return NextResponse.json(
        { detail: "No response body from upstream stream" },
        { status: 502 }
      );
    }

    return new Response(upstreamResponse.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { detail: `Failed to proxy optimization stream: ${error.message || "Connection failed"}` },
      { status: 502 }
    );
  }
}
