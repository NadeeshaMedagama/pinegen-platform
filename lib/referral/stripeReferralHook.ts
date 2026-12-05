import { processReferralUpgradeForEmail } from "@/lib/referral/applyReward";
import { connectToDatabase } from "@/lib/mongodb";
import { recordPartnerPaymentConversion } from "@/lib/partnerships/partnerAttribution";

/** Non-blocking referral and partnership upgrade reward after paid plan change. */
export async function maybeAwardReferralUpgrade(
  email: string,
  packageName: string,
  amountUsd?: number,
  billingCycle?: "monthly" | "annual",
  eventId?: string,
): Promise<void> {

  let isPartner = false;
  try {
    const { db } = await connectToDatabase();
    const partnerRes = await recordPartnerPaymentConversion(db, {
      customerEmail: email,
      planName: packageName,
      amountUsd,
      billingCycle,
      eventId,
    });
    if (partnerRes.converted) {
      isPartner = true;
    }
  } catch (partnerError) {
    console.error("[partnership] payment conversion recording failed:", partnerError);
  }

  if (!isPartner) {
    try {
      await processReferralUpgradeForEmail(email, packageName);
    } catch (error) {
      console.error("[referral] upgrade reward failed:", error);
    }
  }
}

