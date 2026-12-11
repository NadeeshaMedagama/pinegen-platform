import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import type { RequestIdentity } from "@/lib/referral/collections";
import { incrementCustomerReferralClicks } from "@/lib/referral/consolidated/customerReferral";
import {
  appendReferralClick,
} from "@/lib/referral/consolidated/referrerBundleStorage";
import type { ReferrerContext } from "@/lib/referral/consolidated/types";
import { ensureReferralIndexes } from "@/lib/referral/indexes";
import { serverLogger } from "@/lib/serverLogger";

export interface ClickHandlerResult {
  ok: boolean;
  notFound?: boolean;
  inactive?: boolean;
  deduped?: boolean;
  clickId?: ObjectId;
}

export async function handleReferralClick(
  db: Db,
  referrer: ReferrerContext,
  identity: RequestIdentity,
): Promise<ClickHandlerResult> {
  await ensureReferralIndexes(db);

  const { clickId, deduped } = await appendReferralClick(db, referrer, identity);

  if (deduped) {
    await serverLogger.info(
      "Referral click deduplicated (same device/fingerprint within window)",
      {
        refCode: referrer.code,
        fingerprintHashPrefix: identity.fingerprintHash.slice(0, 8),
        existingClickId: clickId.toHexString(),
      },
    );
  } else {
    await incrementCustomerReferralClicks(db, referrer);
    await serverLogger.info(
      "Referral click recorded",
      {
        refCode: referrer.code,
        clickId: clickId.toHexString(),
        fingerprintHashPrefix: identity.fingerprintHash.slice(0, 8),
        hasDeviceId: !!identity.deviceId,
      },
    );
  }

  return {
    ok: true,
    deduped,
    clickId,
  };
}
