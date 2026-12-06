import { NextRequest, NextResponse } from "next/server";
import Joi from "joi";
import { connectToDatabase } from "@/lib/mongodb";
import { requireReferralAuthUser } from "@/lib/referral/requireReferralAuth";
import { serverLogger } from "@/lib/serverLogger";
import { ObjectId } from "mongodb";
import type { Db } from "mongodb";

const PAYMENT_REQUESTS_COLLECTION = "payment_requests";
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

let indexesEnsured = false;
async function ensurePaymentRequestIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;
  try {
    await db.collection(PAYMENT_REQUESTS_COLLECTION).createIndex(
      { idempotencyKey: 1 },
      { unique: true, sparse: true, background: true }
    );
    await db.collection(PAYMENT_REQUESTS_COLLECTION).createIndex(
      { email: 1, createdAt: -1 },
      { background: true }
    );
    await db.collection(PAYMENT_REQUESTS_COLLECTION).createIndex(
      { userId: 1, createdAt: -1 },
      { background: true }
    );
    await db.collection(PAYMENT_REQUESTS_COLLECTION).createIndex(
      { ip: 1, createdAt: -1 },
      { background: true }
    );
    indexesEnsured = true;
  } catch {

  }
}

const withdrawalSchema = Joi.object({
  amount: Joi.number().min(50).required(),
  payoutMethod: Joi.string()
    .valid("PayPal", "Stripe", "Bank Transfer", "Bank", "Wise")
    .default("PayPal"),
  payoutAddress: Joi.string().trim().required(),
  payoutDetails: Joi.object().unknown().optional(),
  note: Joi.string().allow("").optional(),
  idempotencyKey: Joi.string().trim().max(128).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const authUser = await requireReferralAuthUser(req);
    if (!authUser || !authUser.email) {
      return NextResponse.json(
        { error: "Authentication required to submit a withdrawal request." },
        { status: 401 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const { error, value } = withdrawalSchema.validate(body, {
      stripUnknown: true,
    });

    if (error) {
      return NextResponse.json(
        { error: error.details[0]?.message || "Invalid withdrawal request." },
        { status: 400 },
      );
    }

    const { client, db } = await connectToDatabase();
    await ensurePaymentRequestIndexes(db);

    const userEmail = authUser.email.toLowerCase().trim();
    const userId = new ObjectId(String(authUser._id));


    const forwardedFor = req.headers.get("x-forwarded-for");
    const cfConnectingIp = req.headers.get("cf-connecting-ip");
    const realIp = req.headers.get("x-real-ip");
    const rawIp =
      cfConnectingIp ||
      (forwardedFor ? forwardedFor.split(",")[0] : null) ||
      realIp ||
      "";
    const ip = rawIp.replace(/\0/g, "").trim().slice(0, 45) || null;


    const headerIdempotencyKey =
      req.headers.get("idempotency-key")?.trim() ||
      req.headers.get("x-idempotency-key")?.trim() ||
      null;
    const idempotencyKey =
      headerIdempotencyKey ||
      (typeof value.idempotencyKey === "string" ? value.idempotencyKey.trim() : null) ||
      null;


    if (idempotencyKey) {
      const existingRequest = await db
        .collection(PAYMENT_REQUESTS_COLLECTION)
        .findOne({ idempotencyKey });

      if (existingRequest) {
        const isOwner =
          (existingRequest.userId && String(existingRequest.userId) === String(userId)) ||
          (existingRequest.email && existingRequest.email.toLowerCase() === userEmail);

        if (isOwner) {
          return NextResponse.json({
            success: true,
            message: "Withdrawal request already submitted.",
            requestId: String(existingRequest._id),
            paymentRequestId: String(existingRequest._id),
            collection: PAYMENT_REQUESTS_COLLECTION,
            isDuplicate: true,
          });
        }

        return NextResponse.json(
          { error: "Invalid or duplicate idempotency key." },
          { status: 409 }
        );
      }
    }


    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
    const rateLimitFilter: any = {
      createdAt: { $gte: windowStart },
      $or: [
        { email: userEmail },
        { userId },
        ...(ip ? [{ ip }] : []),
      ],
    };

    const recentWithdrawals = await db
      .collection(PAYMENT_REQUESTS_COLLECTION)
      .countDocuments(rateLimitFilter);

    if (recentWithdrawals >= RATE_LIMIT_MAX) {
      return NextResponse.json(
        {
          error:
            "Too many withdrawal requests. Please wait a few minutes before submitting again.",
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": "600",
          },
        }
      );
    }

    const paymentRequestDoc = {
      userId,
      email: userEmail,
      amount: value.amount,
      currency: "USD",
      payoutMethod: value.payoutMethod,
      payoutAddress: value.payoutAddress,
      payoutDetails: value.payoutDetails || null,
      note: value.note || "",
      status: "pending",
      type: "affiliate_withdrawal",
      ip: ip || null,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let insertedId: any = null;
    let transactionAttempted = false;


    if (client && typeof client.startSession === "function") {
      const session = client.startSession();
      try {
        await session.withTransaction(async () => {
          transactionAttempted = true;

          const partner = await db
            .collection("partnership_dashboard")
            .findOne({ email: userEmail }, { session });

          const totalEarnings = Number(
            partner?.totalEarnings ?? partner?.pendingCommission ?? 0
          );


          const activeRequestsAggregate = await db
            .collection(PAYMENT_REQUESTS_COLLECTION)
            .aggregate(
              [
                {
                  $match: {
                    $or: [{ userId }, { email: userEmail }],
                    status: { $in: ["pending", "approved", "paid", "processing"] },
                  },
                },
                {
                  $group: {
                    _id: null,
                    totalActiveAmount: { $sum: "$amount" },
                  },
                },
              ],
              { session }
            )
            .toArray();

          const sumActiveRequests = Number(
            activeRequestsAggregate[0]?.totalActiveAmount || 0
          );

          const totalRequestedWithdrawals = Math.max(
            Number(partner?.totalRequestedWithdrawals ?? 0),
            sumActiveRequests
          );

          const availableBalance = Math.max(
            0,
            totalEarnings - totalRequestedWithdrawals
          );

          if (value.amount > availableBalance) {
            throw new Error(
              `INSUFFICIENT_BALANCE: Requested withdrawal amount ($${value.amount.toFixed(
                2
              )}) exceeds your available balance ($${availableBalance.toFixed(2)} USD).`
            );
          }

          const paymentReqResult = await db
            .collection(PAYMENT_REQUESTS_COLLECTION)
            .insertOne(paymentRequestDoc, { session });

          insertedId = paymentReqResult.insertedId;

          await db.collection("partnership_dashboard").updateOne(
            { email: userEmail },
            {
              $set: {
                lastWithdrawalAt: new Date(),
                payoutMethod: value.payoutMethod,
                payoutAddress: value.payoutAddress,
                ...(value.payoutDetails ? { payoutDetails: value.payoutDetails } : {}),
                updatedAt: new Date(),
              },
              $inc: {
                totalRequestedWithdrawals: value.amount,
              },
            },
            { session, upsert: true }
          );
        });
      } catch (txErr: any) {
        if (txErr?.message?.startsWith("INSUFFICIENT_BALANCE: ")) {
          return NextResponse.json(
            { error: txErr.message.replace("INSUFFICIENT_BALANCE: ", "") },
            { status: 400 }
          );
        }


        if (
          (txErr?.code === 11000 || String(txErr?.message || "").includes("E11000")) &&
          idempotencyKey
        ) {
          let existing = await db
            .collection(PAYMENT_REQUESTS_COLLECTION)
            .findOne({ idempotencyKey });
          if (!existing) {
            await new Promise((r) => setTimeout(r, 150));
            existing = await db
              .collection(PAYMENT_REQUESTS_COLLECTION)
              .findOne({ idempotencyKey });
          }
          if (existing) {
            return NextResponse.json({
              success: true,
              message: "Withdrawal request already submitted.",
              requestId: String(existing._id),
              paymentRequestId: String(existing._id),
              collection: PAYMENT_REQUESTS_COLLECTION,
              isDuplicate: true,
            });
          }

          return NextResponse.json(
            { error: "A withdrawal request with this idempotency key is already being processed. Please refresh in a moment." },
            { status: 409 }
          );
        }


        const msg = String(txErr?.message || "");
        const isTxUnsupported =
          msg.includes("replica set") ||
          msg.includes("standalone") ||
          msg.includes("Transaction numbers are only allowed") ||
          msg.includes("Transactions are not supported");

        if (!isTxUnsupported) {
          throw txErr;
        }
      } finally {
        await session.endSession().catch(() => { });
      }
    }



    if (!insertedId) {
      const partner = await db
        .collection("partnership_dashboard")
        .findOne({ email: userEmail });

      const totalEarnings = Number(
        partner?.totalEarnings ?? partner?.pendingCommission ?? 0
      );


      const activeRequestsAggregate = await db
        .collection(PAYMENT_REQUESTS_COLLECTION)
        .aggregate([
          {
            $match: {
              $or: [{ userId }, { email: userEmail }],
              status: { $in: ["pending", "approved", "paid", "processing"] },
            },
          },
          {
            $group: {
              _id: null,
              totalActiveAmount: { $sum: "$amount" },
            },
          },
        ])
        .toArray();

      const sumActiveRequests = Number(
        activeRequestsAggregate[0]?.totalActiveAmount || 0
      );

      const totalRequestedWithdrawals = Math.max(
        Number(partner?.totalRequestedWithdrawals ?? 0),
        sumActiveRequests
      );

      const availableBalance = Math.max(
        0,
        totalEarnings - totalRequestedWithdrawals
      );

      if (value.amount > availableBalance) {
        return NextResponse.json(
          {
            error: `Requested withdrawal amount ($${value.amount.toFixed(
              2
            )}) exceeds your available balance ($${availableBalance.toFixed(2)} USD).`,
          },
          { status: 400 }
        );
      }


      const reserveResult = await db.collection("partnership_dashboard").findOneAndUpdate(
        {
          email: userEmail,
          $expr: {
            $gte: [
              {
                $subtract: [
                  {
                    $ifNull: [
                      "$totalEarnings",
                      { $ifNull: ["$pendingCommission", 0] },
                    ],
                  },
                  { $ifNull: ["$totalRequestedWithdrawals", 0] },
                ],
              },
              value.amount,
            ],
          },
        },
        {
          $inc: { totalRequestedWithdrawals: value.amount },
          $set: {
            lastWithdrawalAt: new Date(),
            payoutMethod: value.payoutMethod,
            payoutAddress: value.payoutAddress,
            ...(value.payoutDetails ? { payoutDetails: value.payoutDetails } : {}),
            updatedAt: new Date(),
          },
        },
        { returnDocument: "after" }
      );

      if (!reserveResult && partner) {
        return NextResponse.json(
          {
            error: `Requested withdrawal amount ($${value.amount.toFixed(
              2
            )}) exceeds your available balance ($${availableBalance.toFixed(2)} USD).`,
          },
          { status: 400 }
        );
      }

      try {
        const paymentReqResult = await db
          .collection(PAYMENT_REQUESTS_COLLECTION)
          .insertOne(paymentRequestDoc);

        insertedId = paymentReqResult.insertedId;


        if (!reserveResult && !partner) {
          await db.collection("partnership_dashboard").updateOne(
            { email: userEmail },
            {
              $set: {
                lastWithdrawalAt: new Date(),
                payoutMethod: value.payoutMethod,
                payoutAddress: value.payoutAddress,
                ...(value.payoutDetails ? { payoutDetails: value.payoutDetails } : {}),
                updatedAt: new Date(),
              },
              $inc: {
                totalRequestedWithdrawals: value.amount,
              },
            },
            { upsert: true }
          );
        }
      } catch (insertErr: any) {

        try {
          await db.collection("partnership_dashboard").updateOne(
            { email: userEmail },
            { $inc: { totalRequestedWithdrawals: -value.amount } }
          );
        } catch {

        }


        if (
          (insertErr?.code === 11000 || String(insertErr?.message || "").includes("E11000")) &&
          idempotencyKey
        ) {
          let existing = await db
            .collection(PAYMENT_REQUESTS_COLLECTION)
            .findOne({ idempotencyKey });
          if (!existing) {
            await new Promise((r) => setTimeout(r, 150));
            existing = await db
              .collection(PAYMENT_REQUESTS_COLLECTION)
              .findOne({ idempotencyKey });
          }
          if (existing) {
            return NextResponse.json({
              success: true,
              message: "Withdrawal request already submitted.",
              requestId: String(existing._id),
              paymentRequestId: String(existing._id),
              collection: PAYMENT_REQUESTS_COLLECTION,
              isDuplicate: true,
            });
          }

          return NextResponse.json(
            { error: "A withdrawal request with this idempotency key is already being processed. Please refresh in a moment." },
            { status: 409 }
          );
        }

        throw insertErr;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Withdrawal request submitted successfully. Our finance team will review and process your payout.",
      requestId: String(insertedId || ""),
      paymentRequestId: String(insertedId || ""),
      collection: "payment_requests",
    });
  } catch (error) {
    await serverLogger.error(
      "api/affiliates/withdraw POST failed",
      error instanceof Error ? error : new Error(String(error)),
    );
    return NextResponse.json(
      { error: "Failed to process withdrawal request" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const authUser = await requireReferralAuthUser(req);
    if (!authUser || !authUser.email) {
      return NextResponse.json(
        { error: "Authentication required to view payment requests." },
        { status: 401 },
      );
    }

    const { db } = await connectToDatabase();
    const userId = new ObjectId(String(authUser._id));
    const userEmail = authUser.email.toLowerCase().trim();

    const requests = await db
      .collection("payment_requests")
      .find({
        $or: [{ userId }, { email: userEmail }],
      })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      success: true,
      paymentRequests: requests.map((doc) => ({
        id: String(doc._id),
        amount: Number(doc.amount || 0),
        currency: String(doc.currency || "USD"),
        payoutMethod: String(doc.payoutMethod || "Bank Transfer"),
        payoutAddress: String(doc.payoutAddress || ""),
        payoutDetails: doc.payoutDetails || null,
        status: doc.status || "pending",
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      })),
    });
  } catch (error) {
    await serverLogger.error(
      "api/affiliates/withdraw GET failed",
      error instanceof Error ? error : new Error(String(error)),
    );
    return NextResponse.json(
      { error: "Failed to fetch payment requests" },
      { status: 500 },
    );
  }
}
