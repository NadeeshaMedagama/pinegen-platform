import { NextRequest, NextResponse } from "next/server";
import { PricingService } from "@/lib/pricing.service";
import { serverLogger } from "@/lib/serverLogger";

/**
 * Pricing API Route
 *
 * Fetches pricing data from the backend /tier-plan endpoint via PricingService.
 *
 * GET /api/pricing - Fetch current pricing data
 */
export async function GET(request: NextRequest) {
  try {
    const pricing = await PricingService.getPricing();

    // Set cache headers to allow some caching but ensure fresh data
    const headers = new Headers();
    headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");

    return NextResponse.json(
      {
        success: true,
        pricing: {
          proMonthly: pricing.proMonthly,
          proYearly: pricing.proYearly,
          businessMonthly: pricing.businessMonthly,
          businessYearly: pricing.businessYearly,
          enterpriseMonthly: pricing.enterpriseMonthly,
          enterpriseYearly: pricing.enterpriseYearly,
          lastUpdated: pricing.lastUpdated,
        },
      },
      { headers }
    );
  } catch (error) {
    await serverLogger.error(
      "Error fetching pricing from API route",
      error as Error,
      { module: "pricing.api" }
    );
    return NextResponse.json(
      { 
        success: false,
        error: "Failed to fetch pricing",
        pricing: {
          proMonthly: 19,
          proYearly: 183,
          businessMonthly: 90,
          businessYearly: 864,
          enterpriseMonthly: 999,
          enterpriseYearly: 9590,
        }
      },
      { status: 500 }
    );
  }
}

