import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { serverLogger } from "@/lib/serverLogger";
import { withValidation } from "@/lib/validation";
import { contactSchema } from "@/lib/validation-schemas";
import { getLocationFromIp } from "@/lib/geoip";

// Helper function to get Sri Lanka time
function getSriLankaTime() {
  const now = new Date();
  // Add 5 hours and 30 minutes for Sri Lanka time (UTC+5:30)
  return new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
}

async function handleContact(
  request: NextRequest,
  validatedData: {
    firstName: string;
    lastName: string;
    email: string;
    subject: string;
    message: string;
  }
) {
  try {
    const { firstName, lastName, email, subject, message } = validatedData;

    // Connect to database
    const { db } = await connectToDatabase();

    // Extract and sanitize IP
    const forwardedFor = request.headers.get("x-forwarded-for");
    const cfConnectingIp = request.headers.get("cf-connecting-ip");
    const realIp = request.headers.get("x-real-ip");

    let rawIp = cfConnectingIp || (forwardedFor ? forwardedFor.split(',')[0] : null) || realIp || "";
    let ip = rawIp.trim();
    if (!ip) ip = null;

    // Determine country
    let country = "Unknown";
    let location = null;

    // Handle local development IPs cleanly
    const isLocalhost = ip === "127.0.0.1" || ip === "::1" || ip?.startsWith("::ffff:127.0.0.1") || ip === "localhost";

    if (ip && !isLocalhost) {
      try {
        // Wrap with a strict timeout so the geo service doesn't delay submission
        const timeoutPromise = new Promise<null>((resolve) => 
          setTimeout(() => resolve(null), 2000)
        );
        location = await Promise.race([
          // Note: using the source branch's API URL "https://ipwho.is" to keep backward compatibility 
          // or we can omit it to use the new fallback "http://ip-api.com/json" from target branch.
          // Since target branch dropped the hardcoded URL here, we will omit it.
          getLocationFromIp(ip),
          timeoutPromise
        ]);
        
        if (location && location.country) {
          country = location.country;
        }
      } catch (err) {
        // Ignore geo lookup errors to avoid breaking the contact form flow
        await serverLogger.error("GeoIP service error in contact route:", err, { ip }, request);
      }
    }

    // Concatenate subject back to message for legacy db backward compatibility
    const legacyFormatMessage = subject
      ? `${message}\n\nSubject: ${subject}`
      : message;
    // Prepare message document
    const messageDocument = {
      firstName,
      lastName,
      email,
      phone: "N/A", // Phone field removed from form
      message: legacyFormatMessage,
      country,
      receivedAt: getSriLankaTime(),
      isRead: false, // Optional: Track if the message has been read
      location,
    };

    // Insert into messages collection
    const result = await db.collection("messages").insertOne(messageDocument);

    if (result.insertedId) {
      await serverLogger.businessEvent(
        "Contact message saved",
        { insertedId: result.insertedId.toString() },
        request
      );
      return NextResponse.json({
        success: true,
        message: "Message received successfully!",
      });
    } else {
      throw new Error("Failed to save message to database");
    }
  } catch (error: any) {
    await serverLogger.error(
      "Contact form submission error",
      error,
      {},
      request
    );
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export const POST = withValidation(contactSchema, handleContact);
