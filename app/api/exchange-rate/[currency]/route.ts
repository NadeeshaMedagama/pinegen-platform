import { NextRequest, NextResponse } from "next/server";
import { getExchangeRate } from "@/lib/currency/rates.server";

export const revalidate = 86400; // 24 hours

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ currency: string }> },
): Promise<NextResponse> {
  const { currency } = await params;

  if (!currency || !/^[A-Za-z]{3}$/.test(currency)) {
    return NextResponse.json(
      { error: "Invalid currency code. Must be 3 letters (e.g. GBP, AUD)." },
      { status: 400 },
    );
  }

  try {
    const code = currency.toUpperCase();
    const rate = await getExchangeRate(code);
    if (rate === null) {
      return NextResponse.json(
        { error: `Exchange rate unavailable for currency ${code}.` },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { currency: code, rate, fetchedAt: Date.now() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch exchange rate." },
      { status: 500 },
    );
  }
}
