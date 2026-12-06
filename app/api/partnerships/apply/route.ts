import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { serverLogger } from "@/lib/serverLogger";
import { getLocationFromIp } from "@/lib/geoip";
import { validatePlatformUrl } from "@/lib/partnerships/platformUrlValidation";

import type { Db } from "mongodb";

const PARTNERSHIP_APPLICATIONS_COLLECTION = "partnership_applications";
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

let indexesEnsured = false;
async function ensureApplicationIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;
  try {
    await db.collection(PARTNERSHIP_APPLICATIONS_COLLECTION).createIndex(
      { email: 1, createdAt: -1 },
      { background: true },
    );
    await db.collection(PARTNERSHIP_APPLICATIONS_COLLECTION).createIndex(
      { ip: 1, createdAt: -1 },
      { background: true },
    );
    indexesEnsured = true;
  } catch {

  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      firstName,
      lastName = "",
      email,
      platform = "",
      channelUrl = "",
      audienceSize = "",
      contentDescription = "",
    } = body;

    if (!firstName?.trim()) {
      return NextResponse.json(
        { error: "First name is required." },
        { status: 400 },
      );
    }

    if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 },
      );
    }

    const cleanPlatform = String(platform || "").trim();
    const rawChannelUrl = String(channelUrl || "").trim();

    if (!cleanPlatform) {
      return NextResponse.json(
        { error: "Primary platform is required." },
        { status: 400 },
      );
    }

    const urlValidation = validatePlatformUrl(cleanPlatform, rawChannelUrl, { required: true });
    if (!urlValidation.isValid) {
      return NextResponse.json(
        { error: urlValidation.error || "Invalid Channel / Profile URL for selected platform." },
        { status: 400 },
      );
    }
    const normalizedChannelUrl = urlValidation.normalizedUrl || rawChannelUrl;

    const { db } = await connectToDatabase();
    await ensureApplicationIndexes(db);

    const forwardedFor = req.headers.get("x-forwarded-for");
    const cfConnectingIp = req.headers.get("cf-connecting-ip");
    const realIp = req.headers.get("x-real-ip");

    const rawIp =
      cfConnectingIp ||
      (forwardedFor ? forwardedFor.split(",")[0] : null) ||
      realIp ||
      "";
    const ip = rawIp.trim() || null;
    const cleanEmail = email.toLowerCase().trim();


    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
    const rateLimitFilter: any = {
      createdAt: { $gte: windowStart },
      $or: [
        { email: cleanEmail },
        ...(ip ? [{ ip }] : []),
      ],
    };

    const recentApplications = await db
      .collection(PARTNERSHIP_APPLICATIONS_COLLECTION)
      .countDocuments(rateLimitFilter);

    if (recentApplications >= RATE_LIMIT_MAX) {
      return NextResponse.json(
        {
          error:
            "Too many applications submitted. Please wait a few minutes before trying again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "600",
            "Cache-Control": "no-store",
          },
        },
      );
    }

    let country = "Unknown";
    const isLocalhost =
      ip === "127.0.0.1" ||
      ip === "::1" ||
      ip?.startsWith("::ffff:127.0.0.1") ||
      ip === "localhost";

    if (ip && !isLocalhost) {
      try {
        const timeoutPromise = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 2000),
        );
        const location: any = await Promise.race([
          getLocationFromIp(ip),
          timeoutPromise,
        ]);
        if (location?.country) {
          country = location.country;
        }
      } catch {
      }
    }

    const applicationDoc = {
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: String(email).toLowerCase().trim(),
      platform: cleanPlatform || "Other",
      channelUrl: normalizedChannelUrl,
      audienceSize: String(audienceSize || "Not specified").trim(),
      contentDescription: String(contentDescription || "").trim(),
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
      ip,
      country,
    };


    const result = await db
      .collection(PARTNERSHIP_APPLICATIONS_COLLECTION)
      .insertOne(applicationDoc);

    await serverLogger.info("New partnership application submitted", {
      insertedId: result.insertedId.toString(),
      email: applicationDoc.email,
      platform: applicationDoc.platform,
    });

    return NextResponse.json({
      success: true,
      message: "Partnership application submitted successfully!",
      id: result.insertedId.toString(),
    });
  } catch (error: any) {
    await serverLogger.error("api/partnerships/apply POST failed", error);
    return NextResponse.json(
      { error: "Failed to submit partnership application." },
      { status: 500 },
    );
  }
}
