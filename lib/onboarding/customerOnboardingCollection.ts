import type { Db, ObjectId } from "mongodb";
import type { OnboardingProfileDocument } from "./types";

/**
 * Upserts a completion record into the `customer_onboarding` collection.
 * Called by POST /api/onboarding/complete after all 6 steps are answered.
 *
 * `customerId` is the unique key; a second submission by the same user
 * safely overwrites their previous record (e.g. if the page refreshed).
 */
export async function upsertOnboardingComplete(
  db: Db,
  customerId: ObjectId,
  email: string,
  profile: OnboardingProfileDocument,
  completedSteps: string[],
  skippedSteps: string[],
  now: Date,
): Promise<void> {
  const isSkipped = completedSteps.length === 0;
  await db.collection("customer_onboarding").updateOne(
    { customerId },
    {
      $set: {
        customerId,
        email,
        tradingExperience: profile.tradingExperience,
        pineScriptExperience: profile.pineScriptExperience,
        goals: profile.goals,
        markets: profile.markets,
        tradingStyle: profile.tradingStyle,
        referralSources: profile.referralSources,
        completedSteps,
        skippedSteps,
        skipped: isSkipped,
        skippedAt: isSkipped ? now.toISOString() : null,
        lastStepReached: 5, // 0-based; 5 = final step (Goals) 
        completedAt: isSkipped ? null : now.toISOString(),
        updatedAt: now.toISOString(),
      },
      $setOnInsert: {
        createdAt: now.toISOString(),
      },
    },
    { upsert: true },
  );
}

