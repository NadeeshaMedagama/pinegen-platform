import { escapeHtml, sanitizeEmailHref } from "@/lib/emailSanitize";

interface PaymentFailedEmailProps {
  firstName: string;
  retryUrl: string;
  unsubscribeUrl?: string;
}

export const paymentFailedEmailTemplate = ({
  firstName,
  retryUrl,
  unsubscribeUrl = "https://pinegen.ai/email-unsubscribe",
}: PaymentFailedEmailProps) => {
  const safeFirstName = escapeHtml(firstName);
  const safeRetryUrl = sanitizeEmailHref(retryUrl);
  const safeUnsubscribeUrl = sanitizeEmailHref(unsubscribeUrl);

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PineGen AI Payment</title>
  </head>
  <body style="margin:0; padding:0; background:#f0f0f0; font-family:Arial, Helvetica, sans-serif; color:#171717;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f0f0f0; padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="width:560px; max-width:560px; background:#ffffff; border-radius:16px; box-shadow:0 2px 12px rgba(0,0,0,0.07);">
            <tr>
              <td align="center" class="logo-cell" style="padding-bottom: 24px">
                <img
                  src="https://cms.pinegen.ai/uploads/logo_secondary_65fb034436.png"
                  alt="PineGen AI"
                  width="200"
                  height="54"
                  class="logo-img"
                  style="
                    display: block;
                    width: 200px;
                    height: auto;
                    max-width: 240px;
                    margin: 0 auto;
                    border: 0;
                  "
                />
              </td>
            </tr>
            <tr>
              <td style="padding:0 48px;">
                <p style="margin:0 0 18px 0; font-size:15px; line-height:1.6; font-weight:700; color:#111111;">
                  Hi ${safeFirstName},
                </p>
                <p style="margin:0 0 24px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Your payment didn't go through. Click here to try again.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin: 0 auto 24px auto;">
                  <tr>
                    <td style="border-radius:7px; background:#3f4ae0; text-align:center;">
                      <a href="${safeRetryUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; background:#3f4ae0; color:#ffffff; text-decoration:none; text-transform:uppercase; letter-spacing:0.8px; font-size:13px; font-weight:700; line-height:1; padding:14px 22px; border-radius:7px;">
                        Try again
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  If you need help, contact us at <a href="mailto:support@pinegen.ai" style="color:#1e2d5a; text-decoration:underline;">support@pinegen.ai</a>.
                </p>
                <p style="margin:0 0 32px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Sincerely,<br/>PineGen AI Team
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 48px;">
                <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:14px 48px 36px 48px; font-size:12px; line-height:1.6; color:#6b6b70;">
                If you no longer wish to receive product updates or marketing emails, you may
                <a href="${safeUnsubscribeUrl}" target="_blank" rel="noopener noreferrer" style="color:#3f4ae0; text-decoration:underline;">unsubscribe</a> instantly here.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
};