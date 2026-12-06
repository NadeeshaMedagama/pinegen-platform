import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { serverLogger } from "@/lib/serverLogger";
import { getLocationFromIp } from "@/lib/geoip";
import { requireReferralAuthUser } from "@/lib/referral/requireReferralAuth";


import type { Db } from "mongodb";

const SPONSORSHIP_COLLECTION = "sponsorship_deals";
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

let indexesEnsured = false;
async function ensureSponsorshipIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;
  try {

    await db.collection(SPONSORSHIP_COLLECTION).createIndex(
      { email: 1, createdAt: -1 },
      { background: true },
    );
    await db.collection(SPONSORSHIP_COLLECTION).createIndex(
      { ip: 1, createdAt: -1 },
      { background: true },
    );
    await db.collection(SPONSORSHIP_COLLECTION).createIndex(
      { createdAt: -1 },
      { background: true },
    );
    indexesEnsured = true;
  } catch {

  }
}

function sanitizeString(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/\0/g, "")
    .trim()
    .slice(0, maxLength);
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload format." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const rawEmail = sanitizeString(body.email, 254);
    const rawMessage = sanitizeString(body.message, 3000);
    const rawPartnerName = sanitizeString(body.partnerName, 100);
    const rawPlatform = sanitizeString(body.platform, 50);
    const rawAudienceSize = sanitizeString(body.audienceSize, 50);


    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }


    if (!rawMessage || rawMessage.length < 5) {
      return NextResponse.json(
        { error: "Please provide a message or proposal with at least 5 characters." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }


    const forwardedFor = req.headers.get("x-forwarded-for");
    const cfConnectingIp = req.headers.get("cf-connecting-ip");
    const realIp = req.headers.get("x-real-ip");

    const rawIp =
      cfConnectingIp ||
      (forwardedFor ? forwardedFor.split(",")[0] : null) ||
      realIp ||
      "";
    const ip = sanitizeString(rawIp, 45) || null;

    const { db } = await connectToDatabase();
    await ensureSponsorshipIndexes(db);
    const normalizedEmail = rawEmail.toLowerCase();


    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
    const rateLimitFilter: any = {
      createdAt: { $gte: windowStart },
      $or: [
        { email: normalizedEmail },
        ...(ip ? [{ ip }] : []),
      ],
    };

    const recentSubmissions = await db
      .collection(SPONSORSHIP_COLLECTION)
      .countDocuments(rateLimitFilter);

    if (recentSubmissions >= RATE_LIMIT_MAX) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a few minutes before submitting again." },
        { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "600" } }
      );
    }


    let userId: any = null;
    try {
      const authUser = await requireReferralAuthUser(req);
      if (authUser?._id) {
        userId = authUser._id;
      }
    } catch {

    }

    let country = "Unknown";
    const isLocalhost =
      !ip ||
      ip === "127.0.0.1" ||
      ip === "::1" ||
      ip.startsWith("::ffff:127.0.0.1") ||
      ip === "localhost";

    if (ip && !isLocalhost) {
      try {
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 2000)
        );
        const location: any = await Promise.race([
          getLocationFromIp(ip),
          timeoutPromise,
        ]);
        if (location?.country && typeof location.country === "string") {
          country = sanitizeString(location.country, 100);
        }
      } catch {

      }
    }

    const sponsorshipDoc: Record<string, any> = {
      email: normalizedEmail,
      message: rawMessage,
      status: "inquiry",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (userId) {
      sponsorshipDoc.userId = userId;
    }
    if (rawPartnerName) {
      sponsorshipDoc.partnerName = rawPartnerName;
    }
    if (rawPlatform) {
      sponsorshipDoc.platform = rawPlatform;
    }
    if (rawAudienceSize) {
      sponsorshipDoc.audienceSize = rawAudienceSize;
    }
    if (ip) {
      sponsorshipDoc.ip = ip;
    }
    if (country && country !== "Unknown") {
      sponsorshipDoc.country = country;
    }

    const result = await db.collection(SPONSORSHIP_COLLECTION).insertOne(sponsorshipDoc);

    await serverLogger.info("New sponsorship inquiry submitted", {
      insertedId: result.insertedId.toString(),
      email: normalizedEmail,
      collection: SPONSORSHIP_COLLECTION,
      ...(sponsorshipDoc.partnerName ? { partnerName: sponsorshipDoc.partnerName } : {}),
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Sponsorship inquiry submitted successfully! Our team will get in touch shortly.",
        id: result.insertedId.toString(),
      },
      { status: 200 }
    );
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return response;
  } catch (error: any) {
    await serverLogger.error("api/affiliates/sponsorship POST failed", error);
    const errorResponse = NextResponse.json(
      { error: "Failed to submit sponsorship inquiry." },
      { status: 500 }
    );
    errorResponse.headers.set("Cache-Control", "no-store");
    return errorResponse;
  }
}

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireReferralAuthUser(req);
    if (!authUser || !authUser.email) {
      const unauthResponse = NextResponse.json(
        { error: "Authentication required to view sponsorship inquiries." },
        { status: 401 }
      );
      unauthResponse.headers.set("Cache-Control", "no-store");
      return unauthResponse;
    }

    const { db } = await connectToDatabase();
    await ensureSponsorshipIndexes(db);

    const effectiveEmail = authUser.email.toLowerCase().trim();

    const inquiries = await db
      .collection(SPONSORSHIP_COLLECTION)
      .find(
        { email: effectiveEmail },
        {
          projection: {
            _id: 1,
            email: 1,
            message: 1,
            status: 1,
            platform: 1,
            audienceSize: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    const successResponse = NextResponse.json(
      {
        success: true,
        inquiries,
      },
      { status: 200 }
    );
    successResponse.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    return successResponse;
  } catch (error: any) {
    await serverLogger.error("api/affiliates/sponsorship GET failed", error);
    const getErrorResponse = NextResponse.json(
      { error: "Failed to fetch sponsorship inquiries." },
      { status: 500 }
    );
    getErrorResponse.headers.set("Cache-Control", "no-store");
    return getErrorResponse;
  }
}
