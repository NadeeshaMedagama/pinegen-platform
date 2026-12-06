import { NextRequest, NextResponse, after } from "next/server";
import Joi from "joi";
import { EmailService } from "@/lib/emailService";
import { buildReferralSignupLink } from "@/lib/referral/buildReferralLink";
import { ensureReferralCode } from "@/lib/referral/ensureReferralCode";
import { requireReferralAuthUser } from "@/lib/referral/requireReferralAuth";
import { connectToDatabase } from "@/lib/mongodb";
import {
  escapeHtml,
  sanitizeEmailSubjectLine,
} from "@/lib/emailSanitize";
import { serverLogger } from "@/lib/serverLogger";
import { getRedirectBaseUrl } from "@/lib/configServer";
import { referralInviteEmailTemplate } from "@/backend/templates/referralInviteEmail";

const inviteSchema = Joi.object({
  email: Joi.string().email().required(),
});

export async function POST(req: NextRequest) {
  const authUser = await requireReferralAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { error, value } = inviteSchema.validate(body);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const inviteEmail = String(value.email).toLowerCase().trim();
  if (inviteEmail === authUser.email) {
    return NextResponse.json(
      { error: "You cannot invite your own email address." },
      { status: 400 },
    );
  }

  try {
    const { db } = await connectToDatabase();
    const referralCode = await ensureReferralCode(authUser.email);
    const customer = await db.collection("customers").findOne(
      { email: authUser.email },
      { projection: { profileName: 1 } },
    );

    const referralLink = buildReferralSignupLink(referralCode);
    const inviterNameRaw =
      (customer?.profileName as string)?.trim() || authUser.email;
    const inviterNameHtml = escapeHtml(inviterNameRaw);
    const inviterNameSubject = sanitizeEmailSubjectLine(inviterNameRaw);
    const referralLinkHtml = escapeHtml(referralLink);

    const html = referralInviteEmailTemplate({
      inviterName: inviterNameHtml,
      referralLink: referralLinkHtml,
      unsubscribeUrl: `${getRedirectBaseUrl()}/email-unsubscribe?email=${encodeURIComponent(inviteEmail)}`,
    });

    after(async () => {
      const result = await EmailService.sendEmail({
        to: inviteEmail,
        from: process.env.RESEND_FROM_EMAIL || "PineGen AI <noreply@pinegen.ai>",
        subject: `${inviterNameSubject} invited you to PineGen AI`,
        html,
      });

      if (!result.success) {
        await serverLogger.error("Failed to send invitation email asynchronously", new Error(result.error));
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    await serverLogger.error(
      "referral/invite failed",
      err instanceof Error ? err : new Error(String(err)),
    );
    return NextResponse.json(
      { error: "Failed to send invitation" },
      { status: 500 },
    );
  }
}
