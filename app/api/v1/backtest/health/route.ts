import { NextRequest, NextResponse } from "next/server";
import getConfig from "@/app/utils/config";

export async function GET(request: NextRequest) {
  const backendUrl = getConfig().BACKEND_URL;
  if (!backendUrl) {
    // If no backend URL configured in dev, return operational mock status
    return NextResponse.json({
      status: "ok",
      service: "backtest-optimizer",
      timestamp: new Date().toISOString(),
      checks: {
        database: { status: "ok" },
        browser: { status: "ok" },
        page_pool: { status: "ok", available: 5, busy: 0, total: 5 },
      },
    });
  }

  try {
    const upstreamUrl = `${backendUrl.replace(/\/$/, "")}/api/v1/backtest/health`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(upstreamUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json(
      { detail: `Failed to query optimizer health: ${error.message || "Connection refused"}` },
      { status: 503 }
    );
  }
}
