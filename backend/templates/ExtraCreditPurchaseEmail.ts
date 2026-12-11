interface ExtraCreditPurchaseEmailProps {
  firstName: string;
  generations: number;
  amount: string;
  paymentDate: string;
  manageUrl?: string;
  unsubscribeUrl?: string;
}

export const extraCreditPurchaseEmailTemplate = ({
  firstName,
  generations,
  amount,
  paymentDate,
  manageUrl = "https://pinegen.ai/app",
  unsubscribeUrl = "https://pinegen.ai/email-unsubscribe",
}: ExtraCreditPurchaseEmailProps) => {
  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PineGen AI Payment Confirmation - Extra Credits</title>
  </head>
  <body style="margin:0; padding:0; background:#f0f0f0; font-family:Arial, Helvetica, sans-serif; color:#171717;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f0f0f0; padding:32px 0;">
      <tr>
        <td align="center">
          <!-- Outer white card -->
          <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="width:560px; max-width:560px; background:#ffffff; border-radius:16px; box-shadow:0 2px 12px rgba(0,0,0,0.07);">

            <!-- HEADER: Logo + Brand Name -->
             <tr>
                    <td align="center" class="logo-cell" style="padding-bottom: 24px; padding-top: 24px;">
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

            <!-- BODY CONTENT -->
            <tr>
              <td style="padding:0 48px;">

                <!-- Greeting -->
                <p style="margin:0 0 18px 0; font-size:15px; line-height:1.6; font-weight:700; color:#111111;">
                  Dear ${firstName},
                </p>

                <!-- Paragraph 1 -->
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Thank you. We've successfully received your payment for extra AI code generations on PineGen AI.
                </p>

                <!-- Paragraph 2 -->
                <p style="margin:0 0 20px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Your extra credits have been added to your account and are ready to use immediately.
                </p>

                <!-- Payment Details Block -->
                <p style="margin:0 0 6px 0; font-size:15px; line-height:1.65; font-weight:700; color:#111111;">
                  Payment details
                </p>
                <p style="margin:0 0 20px 0; font-size:15px; line-height:1.8; color:#1a1a1a;">
                  Item: ${generations} Extra AI Code Generations<br/>
                  Amount paid: ${amount}<br/>
                  Payment date: ${paymentDate}
                </p>

                <!-- Paragraph 3 -->
                <p style="margin:0 0 24px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  You can view your current balance and manage your account at any time from your account settings.
                </p>

                <!-- CTA Button -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 24px auto;">
                  <tr>
                    <td align="center" style="border-radius:100px; background:#3f4ae0;">
                      <a href="${manageUrl}" target="_blank" rel="noopener noreferrer"
                        style="display:inline-block; background:#3f4ae0; color:#ffffff; text-decoration:none; text-transform:uppercase; letter-spacing:0.8px; font-size:12px; font-weight:700; line-height:1; padding:14px 24px; border-radius:100px;">
                        Open App to Start Generating
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Support paragraph -->
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  If you have any questions about your billing or credits, contact us at <a href="mailto:support@pinegen.ai" style="color:#1a1a1a; text-decoration:underline;">support@pinegen.ai</a>.
                </p>

                <!-- Thank you line -->
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Thank you for choosing PineGen AI.
                </p>

                <!-- Sign-off -->
                <p style="margin:0 0 32px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Sincerely,<br/>PineGen AI Team
                </p>

              </td>
            </tr>

            <!-- DIVIDER -->
            <tr>
              <td style="padding:0 48px;">
                <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
              </td>
            </tr>

            <!-- SOCIAL ICONS -->
            <tr>
              <td align="center" style="padding:20px 48px 8px 48px;">
                <a href="https://www.youtube.com/@pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/youtube/171717" alt="YouTube" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://t.me/PineScriptsAI" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/telegram/171717" alt="Telegram" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://www.instagram.com/pinescriptsai/" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/instagram/171717" alt="Instagram" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://x.com/pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/x/171717" alt="X" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://www.facebook.com/pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/facebook/171717" alt="Facebook" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://www.tiktok.com/@pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <img src="https://cdn.simpleicons.org/tiktok/171717" alt="TikTok" width="16" height="16" style="display:block; border:0;" />
                </a>
                <a href="https://www.linkedin.com/company/pinegen-ai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <!-- Avoid SVG icons here (many email clients block SVG). -->
                  <span style="display:inline-block; width:16px; height:16px; border-radius:3px; background:#171717; color:#ffffff; font-size:11px; line-height:16px; text-align:center; font-weight:700; font-family:Arial, Helvetica, sans-serif;">
                    in
                  </span>
                </a>
              </td>
            </tr>

            <!-- FOOTER TEXT 1 -->
            <tr>
              <td align="center" style="padding:14px 48px 0 48px; font-size:12px; line-height:1.6; color:#6b6b70;">
                You're receiving this message because you created an account with Pinegen AI, started a trial, subscribed, or previously interacted with our product or website.
              </td>
            </tr>

            <!-- FOOTER TEXT 2 – unsubscribe -->
            <tr>
              <td align="center" style="padding:10px 48px 36px 48px; font-size:12px; line-height:1.6; color:#6b6b70;">
                If you no longer wish to receive product updates or marketing emails, you may
                <a href="${unsubscribeUrl}" target="_blank" rel="noopener noreferrer" style="color:#3f4ae0; text-decoration:underline;">unsubscribe</a> instantly here.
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
