import type { Db } from "mongodb";
import { AsyncTask, SimpleIntervalJob, ToadScheduler } from "toad-scheduler";
import { processAllPendingReferralAttributions } from "@/lib/referral/pendingAttribution";
import { serverLogger } from "@/lib/serverLogger";

const DRAIN_BATCH_LIMIT = 50;
/** Minimum gap between drains when triggered from API routes (ms). */
const MIN_OPPORTUNISTIC_DRAIN_MS = 5 * 60 * 1000;
const DEFAULT_INTERVAL_SECONDS = 15 * 60;
const STARTUP_DELAY_MS = 15_000;

let schedulerStarted = false;
let drainInFlight = false;
let lastDrainAt = 0;

function isDrainEnabled(): boolean {
  return process.env.REFERRAL_PENDING_DRAIN_ENABLED !== "false";
}

function getIntervalSeconds(): number {
  const raw = Number(process.env.REFERRAL_PENDING_DRAIN_INTERVAL_SECONDS);
  if (!Number.isFinite(raw) || raw < 60) {
    return DEFAULT_INTERVAL_SECONDS;
  }
  return Math.min(raw, 24 * 60 * 60);
}

async function drainPendingAttributions(db: Db): Promise<void> {
  const result = await processAllPendingReferralAttributions(db, {
    limit: DRAIN_BATCH_LIMIT,
  });
  if (result.processed > 0) {
    await serverLogger.info("Referral pending attribution drain completed", {
      ...result,
    });
  }
}

async function runPendingAttributionDrain(): Promise<void> {
  if (!isDrainEnabled() || drainInFlight) {
    return;
  }

  drainInFlight = true;
  try {
    const { connectToDatabase } = await import("@/lib/mongodb");
    const { db } = await connectToDatabase();
    await drainPendingAttributions(db);
    lastDrainAt = Date.now();
  } catch (error) {
    await serverLogger.error(
      "Referral pending attribution drain failed",
      error instanceof Error ? error : new Error(String(error)),
    );
  } finally {
    drainInFlight = false;
  }
}

/**
 * Opportunistic drain from API routes (throttled; scheduler handles steady polling).
 */
export function maybeDrainPendingAttributionQueue(): void {
  if (!isDrainEnabled()) return;

  const now = Date.now();
  if (drainInFlight || now - lastDrainAt < MIN_OPPORTUNISTIC_DRAIN_MS) {
    return;
  }

  void runPendingAttributionDrain();
}

/**
 * In-process scheduler (toad-scheduler). Runs inside the Node server - not OS/GitHub cron.
 * Disable with REFERRAL_PENDING_DRAIN_ENABLED=false.
 * Interval: REFERRAL_PENDING_DRAIN_INTERVAL_SECONDS (default 900).
 *
 * Multi-replica deployments: each instance starts its own scheduler, but concurrent
 * processing is safe because processPendingReferralAttribution uses an atomic
 * findOneAndUpdate claim with a stale-processing timeout. Disable the scheduler on
 * all-but-one replica (REFERRAL_PENDING_DRAIN_ENABLED=false) and rely on the admin
 * POST endpoint or an external cron if strict single-processor behaviour is required.
 */
export function startPendingAttributionScheduler(): void {
  if (schedulerStarted || process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  if (!isDrainEnabled()) {
    void serverLogger.info(
      "Referral pending attribution scheduler disabled (REFERRAL_PENDING_DRAIN_ENABLED=false)",
    );
    return;
  }

  schedulerStarted = true;
  const intervalSeconds = getIntervalSeconds();

  const scheduler = new ToadScheduler();
  const drainTask = new AsyncTask(
    "referral-pending-attribution-drain",
    () => runPendingAttributionDrain(),
    (error: Error) => {
      void serverLogger.error(
        "Referral pending attribution scheduled drain failed",
        error,
      );
    },
  );
  scheduler.addSimpleIntervalJob(
    new SimpleIntervalJob(
      { seconds: intervalSeconds, runImmediately: false },
      drainTask,
      { id: "referral-pending-attribution-drain", preventOverrun: true },
    ),
  );

  setTimeout(() => {
    void runPendingAttributionDrain();
  }, STARTUP_DELAY_MS);

  void serverLogger.info("Referral pending attribution scheduler started", {
    intervalSeconds,
    batchLimit: DRAIN_BATCH_LIMIT,
  });
}

/** @deprecated Use startPendingAttributionScheduler */
export function schedulePendingAttributionDrainOnStartup(): void {
  startPendingAttributionScheduler();
}
