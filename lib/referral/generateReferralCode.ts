import { randomBytes } from "crypto";
import type { ObjectId } from "mongodb";

/**
 * Build a unique referral code from user id + email local-part + random suffix.
 * Example: id tail "A1B2" + email "JOH" + random "7X9K" => "A1B2JOH7X9K"
 */
export function generateReferralCode(userId: ObjectId, email: string): string {
  const idPart = userId.toHexString().slice(-4).toUpperCase();
  const localPart = email
    .split("@")[0]
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase();
  const emailPart = localPart.length > 0 ? localPart : "USR";
  const randomPart = randomBytes(2).toString("hex").toUpperCase();
  return `${idPart}${emailPart}${randomPart}`.slice(0, 12);
}
