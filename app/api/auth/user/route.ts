import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { customerHasCompletedOnboarding } from "@/lib/onboarding/customerOnboardingGate";
import { parse } from "cookie";
import {
  appendAuthCookie,
  appendClearAuthCookies,
  applyNoStoreHeaders,
  getAuthTokenFromRequest,
} from "@/lib/authSession";

// Helper function to check and refresh session
async function checkAndRefreshSession(token: string, request: NextRequest) {
  const { db } = await connectToDatabase();

  // Find user by token
  const user = await db.collection("customers").findOne(
    { token },
    {
      projection: {
        password: 0,
      },
    }
  );

  if (!user) {
    return { user: null, expired: false };
  }

  // Check if session is expired
  const now = new Date();
  const sessionExpiresAt = user.sessionExpiresAt
    ? new Date(user.sessionExpiresAt)
    : null;

  if (sessionExpiresAt && sessionExpiresAt < now) {
    // Session expired - clear token
    await db
      .collection("customers")
      .updateOne(
        { _id: user._id },
        { $unset: { token: "", sessionExpiresAt: "" } }
      );
    return { user: null, expired: true };
  }

  // Session is valid - refresh it (extend by 7 days from now)
  const newSessionExpiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
  ).toISOString();
  await db
    .collection("customers")
    .updateOne(
      { _id: user._id },
      { $set: { sessionExpiresAt: newSessionExpiresAt } }
    );

  return { user, expired: false };
}

/** Safe subset of the customer document for the browser (never includes password). */
function buildPublicUser(user: Record<string, unknown>) {
  return {
    id: (user._id as { toString: () => string }).toString(),
    email: user.email,
    isPaid: user.isPaid || false,
    hasSetPassword: user.hasSetPassword || false,
    package: user.package,
    status: user.status,
    isVerified: user.isVerified,
    profileName: user.profileName || "",
    links: user.links || {
      tradingview: "",
      telegram: "",
      github: "",
      website: "",
    },
    hasCompletedOnboarding: customerHasCompletedOnboarding(user),
  };
}
export async function POST(request: NextRequest) {
  try {
    const token = getAuthTokenFromRequest(request);

    if (!token) {
      const response = NextResponse.json(
        { error: "Authentication token missing" },
        { status: 401 }
      );
      return applyNoStoreHeaders(response);
    }

    // Check and refresh session
    const { user, expired } = await checkAndRefreshSession(token, request);

    if (!user) {
      const response = NextResponse.json(
        {
          error: expired
            ? "Session expired. Please log in again."
            : "Authentication failed",
        },
        { status: 401 }
      );
      applyNoStoreHeaders(response);

      if (expired) {
        appendClearAuthCookies(response, request);
      }

      return response;
    }

    const response = NextResponse.json({
      user: buildPublicUser(user as Record<string, unknown>),
    });

    appendAuthCookie(response, request, token);
    applyNoStoreHeaders(response);

    return response;
  } catch (error: any) {
    console.error("User data error:", error);
    const response = NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
    return applyNoStoreHeaders(response);
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = getAuthTokenFromRequest(request);

    if (!token) {
      // Return 200 with null user to avoid 401 in browser console
      const response = NextResponse.json(
        { user: null, status: "unauthenticated" },
        { status: 200 }
      );
      return applyNoStoreHeaders(response);
    }

    // Check and refresh session
    const { user, expired } = await checkAndRefreshSession(token, request);

    if (!user) {
      // Return 200 with null user to avoid 401 in browser console
      const response = NextResponse.json(
        { user: null, status: "expired" },
        { status: 200 }
      );
      applyNoStoreHeaders(response);

      if (expired) {
        appendClearAuthCookies(response, request);
      }

      return response;
    }

    const response = NextResponse.json({
      user: buildPublicUser(user as Record<string, unknown>),
    });

    appendAuthCookie(response, request, token);
    applyNoStoreHeaders(response);

    return response;
  } catch (error: any) {
    console.error("User data error:", error);
    const response = NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
    return applyNoStoreHeaders(response);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = getAuthTokenFromRequest(request);

    if (!token) {
      const response = NextResponse.json(
        { error: "Authentication token missing" },
        { status: 401 }
      );
      return applyNoStoreHeaders(response);
    }

    const { db } = await connectToDatabase();
    const { profileName, links } = await request.json();

    const update: any = {};
    if (profileName !== undefined) update.profileName = profileName;
    if (links !== undefined) update.links = links;

    await db.collection("customers").updateOne({ token }, { $set: update });

    const user = await db.collection("customers").findOne({ token });

    if (!user) {
      const response = NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
      return applyNoStoreHeaders(response);
    }

    const response = NextResponse.json({ user });
    return applyNoStoreHeaders(response);
  } catch (error: any) {
    const response = NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
    return applyNoStoreHeaders(response);
  }
}
