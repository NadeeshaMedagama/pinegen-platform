interface ReferralInviteEmailProps {
  /** HTML-escaped inviter display name */
  inviterName: string;
  /** HTML-escaped referral signup URL */
  referralLink: string;
  unsubscribeUrl?: string;
  privacyPolicyUrl?: string;
}


const BRAND_BLUE = "#3541ED";
const HEADING_BLUE = "#767EF6";

const BENEFIT_ICONS = {
  gift: "https://img.icons8.com/fluency/48/gift.png",
  sparkles: "https://img.icons8.com/fluency/48/sparkling.png",
  users: "https://img.icons8.com/fluency/48/conference-call.png",
  shield: "https://img.icons8.com/fluency/48/privacy.png",
} as const;

function benefitCard(
  iconUrl: string,
  iconAlt: string,
  title: string,
  description: string,
): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7; border-radius:12px;">
      <tr>
        <td style="padding:16px 14px; text-align:left;">
          <img
            src="${iconUrl}"
            alt="${iconAlt}"
            width="28"
            height="28"
            style="display:block; width:28px; height:28px; border:0; margin:0 0 10px 0;"
          />
          <p style="margin:0 0 6px 0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:14px; font-weight:700; line-height:1.35; color:#191919; text-align:left;">
            ${title}
          </p>
          <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:13px; font-weight:400; line-height:1.5; color:#5c5c5c; text-align:left;">
            ${description}
          </p>
        </td>
      </tr>
    </table>
  `;
}

function renderEmailSocialIcons(): string {
  const iconGap = "margin:0 14px;";
  return `
    <a href="https://www.youtube.com/@pinegenai" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/youtube/171717" alt="YouTube" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://t.me/PineGenAI" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/telegram/171717" alt="Telegram" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://www.instagram.com/pinegenai" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/instagram/171717" alt="Instagram" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://x.com/PineGenAI" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/x/171717" alt="X" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://www.facebook.com/PineGenAi/" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/facebook/171717" alt="Facebook" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://www.tiktok.com/@pinegenai" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <img src="https://cdn.simpleicons.org/tiktok/171717" alt="TikTok" width="16" height="16" style="display:block; border:0;" />
    </a>
    <a href="https://www.linkedin.com/showcase/pinegen-ai" target="_blank" rel="noopener noreferrer" style="display:inline-block; ${iconGap}">
      <span style="display:inline-block; width:16px; height:16px; border-radius:3px; background:#171717; color:#ffffff; font-size:11px; line-height:16px; text-align:center; font-weight:700; font-family:Arial, Helvetica, sans-serif;">
        in
      </span>
    </a>
  `;
}

function howItWorksStep(
  step: string,
  title: string,
  description: string,
): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
      <tr>
        <td width="36" valign="top" style="padding-right:12px;">
          <div style="width:28px; height:28px; border-radius:50%; background:${BRAND_BLUE}; color:#ffffff; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:14px; font-weight:700; line-height:28px; text-align:center;">
            ${step}
          </div>
        </td>
        <td valign="top">
          <p style="margin:0 0 4px 0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:14px; font-weight:700; line-height:1.4; color:#191919;">
            ${title}
          </p>
          <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:13px; font-weight:400; line-height:1.5; color:#5c5c5c;">
            ${description}
          </p>
        </td>
      </tr>
    </table>
  `;
}

export const referralInviteEmailTemplate = ({
  inviterName,
  referralLink,
  unsubscribeUrl = "https://pinegen.ai/email-unsubscribe",
  privacyPolicyUrl = "https://www.pinegen.ai/privacy",
}: ReferralInviteEmailProps) => {
  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>You're invited to PineGen AI</title>
    <style>
      body {
        margin: 0;
        padding: 0;
        -webkit-text-size-adjust: 100%;
      }
      table {
        border-collapse: collapse;
      }
      a {
        text-decoration: none;
      }
      img {
        max-width: 100%;
        height: auto;
      }
      @media screen and (max-width: 600px) {
        .outer-pad {
          padding: 24px 16px !important;
        }
        .card-pad {
          padding: 24px 20px 32px !important;
        }
        .benefit-col {
          display: block !important;
          width: 100% !important;
          padding: 0 0 12px 0 !important;
        }
        .cta-btn {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
      }
    </style>
  </head>
  <body style="margin:0; padding:0; background:#f0f0f0; font-family:Inter, 'Segoe UI', Arial, sans-serif; color:#191919;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%; background:#f0f0f0;">
      <tr>
        <td align="center" class="outer-pad" style="padding:40px 20px;">
          <table
            role="presentation"
            cellpadding="0"
            cellspacing="0"
            style="max-width:560px; width:100%; background:#ffffff; border:1px solid #e4e4e7; border-radius:16px; overflow:hidden;"
          >
            <tr>
              <td class="card-pad" style="padding:32px 40px 36px;">
                <!-- Logo -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:28px;">
                      <img
                        src="https://cms.pinegen.ai/uploads/logo_secondary_65fb034436.png"
                        alt="PineGen AI"
                        width="200"
                        height="54"
                        style="display:block; width:200px; height:auto; max-width:240px; margin:0 auto; border:0;"
                      />
                    </td>
                  </tr>
                </table>

                <!-- Heading -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" style="padding-bottom:16px;">
                      <h1 style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:28px; font-weight:800; line-height:1.25; color:${HEADING_BLUE}; text-align:left;">
                        You're invited to PineGen AI
                      </h1>
                    </td>
                  </tr>
                </table>

                <!-- Intro -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" style="padding-bottom:28px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:16px; font-weight:400; line-height:1.55; color:#191919; text-align:left;">
                        <strong>${inviterName}</strong> invited you to join PineGen AI and earn free credits when you sign up.
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- CTA -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:32px;">
                      <a
                        href="${referralLink}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="cta-btn"
                        style="display:block; width:100%; max-width:100%; box-sizing:border-box; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:14px; font-weight:700; line-height:1; letter-spacing:0.6px; color:#ffffff; background-color:${BRAND_BLUE}; border-radius:12px; padding:16px 24px; text-align:center; text-transform:uppercase;"
                      >
                        Accept invitation
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Divider -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-bottom:24px;">
                      <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
                    </td>
                  </tr>
                </table>

                <!-- What you get -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:18px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:16px; font-weight:700; line-height:1.4; color:#191919; text-align:center;">
                        What you get when you join
                      </p>
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
                  <tr>
                    <td class="benefit-col" width="50%" valign="top" style="padding:0 6px 12px 0;">
                      ${benefitCard(BENEFIT_ICONS.gift, "Free credits", "Free credits", "Get bonus credits instantly when you sign up via this invite link.")}
                    </td>
                    <td class="benefit-col" width="50%" valign="top" style="padding:0 0 12px 6px;">
                      ${benefitCard(BENEFIT_ICONS.sparkles, "AI-powered generation", "AI-powered generation", "Create Pine Script Strategies faster with cutting-edge AI.")}
                    </td>
                  </tr>
                  <tr>
                    <td class="benefit-col" width="50%" valign="top" style="padding:0 6px 0 0;">
                      ${benefitCard(BENEFIT_ICONS.users, "Simple to use", "Simple to use", "No learning curve, just type your prompt and get results in seconds.")}
                    </td>
                    <td class="benefit-col" width="50%" valign="top" style="padding:0 0 0 6px;">
                      ${benefitCard(BENEFIT_ICONS.shield, "Secure and private", "Secure &amp; private", "Your data is encrypted and never used to train third-party models.")}
                    </td>
                  </tr>
                </table>

                <!-- Divider -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding:24px 0;">
                      <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
                    </td>
                  </tr>
                </table>

                <!-- How it works -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" style="padding-bottom:18px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:16px; font-weight:700; line-height:1.4; color:#191919; text-align:left;">
                        How it works
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      ${howItWorksStep("1", "Click the button above", "Accept the invitation and land on the PineGen AI signup page.")}
                      ${howItWorksStep("2", "Create your account", "Sign up with your email or continue with Google in seconds.")}
                      ${howItWorksStep("3", "Start generating", "Your free credits are applied automatically, start creating right away.")}
                    </td>
                  </tr>
                </table>

                <!-- Divider -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding:8px 0 24px;">
                      <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
                    </td>
                  </tr>
                </table>

                <!-- Fallback link -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" style="padding-bottom:12px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:14px; font-weight:400; line-height:1.5; color:#5c5c5c; text-align:left;">
                        Or copy this link directly into your browser:
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding-bottom:28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7; border-radius:10px;">
                        <tr>
                          <td style="padding:14px 16px; text-align:left;">
                            <a
                              href="${referralLink}"
                              target="_blank"
                              rel="noopener noreferrer"
                              style="font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:13px; font-weight:500; line-height:1.5; color:${BRAND_BLUE}; word-break:break-all;"
                            >
                              ${referralLink}
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Divider -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-bottom:20px;">
                      <div style="border-top:1px solid #e4e4e7; font-size:1px; line-height:1px;">&nbsp;</div>
                    </td>
                  </tr>
                </table>

                <!-- Social icons -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding:12px 0 24px;">
                      ${renderEmailSocialIcons()}
                    </td>
                  </tr>
                </table>

                <!-- Footer disclaimer -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding-bottom:8px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:12px; font-weight:400; line-height:1.6; color:#6b6b70; text-align:center;">
                        You received this email because ${inviterName} sent you an invitation.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding-bottom:16px;">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:12px; font-weight:400; line-height:1.6; color:#6b6b70; text-align:center;">
                        If you didn't expect this, you can safely ignore it.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center">
                      <p style="margin:0; font-family:Inter, 'Segoe UI', Arial, sans-serif; font-size:12px; font-weight:400; line-height:1.6; color:#6b6b70; text-align:center;">
                        <a href="${unsubscribeUrl}" target="_blank" rel="noopener noreferrer" style="color:#6b6b70; text-decoration:underline;">Unsubscribe</a>
                        &nbsp;&middot;&nbsp;
                        <a href="${privacyPolicyUrl}" target="_blank" rel="noopener noreferrer" style="color:#6b6b70; text-decoration:underline;">Privacy Policy</a>
                      </p>
                    </td>
                  </tr>
                </table>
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
