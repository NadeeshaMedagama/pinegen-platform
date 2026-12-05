interface SubscriptionCancellationEmailProps {
  firstName: string;
  planName: string;
  endDate: string;
  reSubscribeUrl?: string;
  unsubscribeUrl?: string;
}

export const subscriptionCancellationEmailTemplate = ({
  firstName,
  planName,
  endDate,
  reSubscribeUrl = "https://pinegen.ai/pricing",
  unsubscribeUrl = "https://pinegen.ai/email-unsubscribe",
}: SubscriptionCancellationEmailProps) => {
  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PineGen AI Subscription Update</title>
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
                  Dear ${firstName},
                </p>
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  This email confirms that your PineGen AI ${planName} subscription has been cancelled successfully.
                </p>
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  Your subscription will remain active until ${endDate}, and you will continue to have access to your paid plan features until that date. After that, your account will move to the Basic Plan which you can access free.
                </p>
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  We're sorry to see you go, and we appreciate having you with PineGen AI.
                </p>
                <p style="margin:0 0 24px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  If your cancellation was made by mistake, or would like to subscribe again later, you can easily re-activate your subscription.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;">
                  <tr>
                    <td style="border-radius:7px; background:#3f4ae0;">
                      <a href="${reSubscribeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; background:#3f4ae0; color:#ffffff; text-decoration:none; text-transform:uppercase; letter-spacing:0.8px; font-size:13px; font-weight:700; line-height:1; padding:14px 22px; border-radius:7px;">
                        Re-Subscribe
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 16px 0; font-size:15px; line-height:1.65; color:#1a1a1a;">
                  If you need help, please contact us at <a href="mailto:support@pinegen.ai" style="color:#1e2d5a; text-decoration:underline;">support@pinegen.ai</a>.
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
              <td align="center" style="padding:20px 48px 8px 48px;">
                <a href="https://www.youtube.com/@pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/youtube/171717" alt="YouTube" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://t.me/PineScriptsAI" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/telegram/171717" alt="Telegram" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://www.instagram.com/pinescriptsai/" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/instagram/171717" alt="Instagram" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://x.com/pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/x/171717" alt="X" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://www.facebook.com/pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/facebook/171717" alt="Facebook" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://www.tiktok.com/@pinescriptsai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;"><img src="https://cdn.simpleicons.org/tiktok/171717" alt="TikTok" width="16" height="16" style="display:block; border:0;" /></a>
                <a href="https://www.linkedin.com/company/pinegen-ai" target="_blank" rel="noopener noreferrer" style="display:inline-block; margin:0 8px;">
                  <span style="display:inline-block; width:16px; height:16px; border-radius:3px; background:#171717; color:#ffffff; font-size:11px; line-height:16px; text-align:center; font-weight:700; font-family:Arial, Helvetica, sans-serif;">in</span>
                </a>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:14px 48px 0 48px; font-size:12px; line-height:1.6; color:#6b6b70;">
                You're receiving this message because you created an account with Pinegen AI, started a trial, subscribed, or previously interacted with our product or website.
              </td>
            </tr>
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
