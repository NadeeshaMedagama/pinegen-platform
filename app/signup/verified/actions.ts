"use server";

import { verifyAuthFlowToken } from "@/lib/authFlowJwt";
import { connectToDatabase } from "@/lib/mongodb";

export async function consumeAnalyticsToken(token: string): Promise<boolean> {
  const verifyResult = verifyAuthFlowToken(token, "analytics_track");
  if (!verifyResult.valid) {
    return false;
  }
  
  const claims = verifyResult.claims;
  if (claims.purpose !== "analytics_track" || !claims.email) {
    return false;
  }

  try {
    const { db } = await connectToDatabase();
    
    // Atomically mark the customer as tracked. 
    // If signupAnalyticsTracked is already true, modifiedCount will be 0, preventing replay attacks.
    const result = await db.collection("customers").updateOne(
      { 
        email: { $regex: new RegExp(`^${claims.email}$`, "i") },
        signupAnalyticsTracked: { $ne: true } 
      },
      { 
        $set: { 
          signupAnalyticsTracked: true, 
          signupAnalyticsTrackedAt: new Date() 
        } 
      }
    );

    return result.modifiedCount > 0;
  } catch (error) {
    console.error("Error persisting token consumption:", error);
    return false;
  }
}
