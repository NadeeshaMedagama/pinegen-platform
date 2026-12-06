import { NextRequest } from "next/server";
import { parse } from "cookie";
import { connectToDatabase } from "@/lib/mongodb";

export async function requireReferralAuthUser(
  req: NextRequest,
): Promise<{ email: string; _id: unknown } | null> {
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = parse(cookieHeader);
  const token = cookies.auth_token;
  if (!token) return null;

  const { db } = await connectToDatabase();
  const user = await db.collection("customers").findOne(
    { token },
    {
      projection: {
        email: 1,
        sessionExpiresAt: 1,
        referralCode: 1,
        referralCreditsTotal: 1,
        referralCreditsAvailable: 1,
        referralCreditsPending: 1,
      },
    },
  );

  if (!user?.email) return null;
  if (user.sessionExpiresAt && new Date(user.sessionExpiresAt) < new Date()) {
    return null;
  }

  return { email: String(user.email).toLowerCase().trim(), _id: user._id };
}
