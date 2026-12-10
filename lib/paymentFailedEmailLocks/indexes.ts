import type { Db } from "mongodb";
import {
  type PaymentFailedEmailLockDoc,
  PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION,
} from "@/lib/paymentFailedEmailLocks/constants";

const TTL_INDEX_NAME = "paymentFailedEmailLocks_expiresAt_ttl";

type IndexesGlobal = { __paymentFailedEmailLockIndexesEnsured?: boolean };

function locks(db: Db) {
  return db.collection<PaymentFailedEmailLockDoc>(
    PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION,
  );
}

/** Ensure TTL index exists for payment-failed email idempotency locks. */
export async function ensurePaymentFailedEmailLockIndexes(
  db: Db,
): Promise<void> {
  if ((globalThis as IndexesGlobal).__paymentFailedEmailLockIndexesEnsured) {
    return;
  }

  await locks(db).createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0, name: TTL_INDEX_NAME },
  );

  (globalThis as IndexesGlobal).__paymentFailedEmailLockIndexesEnsured = true;
}
