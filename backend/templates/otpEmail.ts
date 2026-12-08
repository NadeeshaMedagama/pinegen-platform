export const otpEmailTemplate = (otp: string, email: string) => {
  const digits = otp.replace(/\D/g, "").split("");
  const otpBoxes = digits
    .map(
      (d) => `
        <td align="center" style="padding: 4px;">
          <span
            style="
              display: inline-block;
              width: 48px;
              height: 56px;
              line-height: 56px;
              font-family: Inter, 'Segoe UI', sans-serif;
              font-size: 28px;
              font-weight: 700;
              color: #191919;
              background-color: #f0f0f0;
              border: 2px solid #d1d5db;
              border-radius: 12px;
              text-align: center;
            "
          >${d}</span>
        </td>
      `
    )
    .join("");

  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Forgot your password - PineGen AI</title>
    <!--[if mso]>
      <noscript>
        <xml>
          <o:OfficeDocumentSettings>
            <o:PixelsPerInch>96</o:PixelsPerInch>
          </o:OfficeDocumentSettings>
        </xml>
      </noscript>
    <![endif]-->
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
    </style>
  </head>
  <body
    style="
      margin: 0;
      padding: 0;
      font-family:
        Inter, &quot;Segoe UI&quot;, Tahoma, Geneva, Verdana, sans-serif;
    "
  >
    <table
      role="presentation"
      width="100%"
      cellpadding="0"
      cellspacing="0"
      style="width: 100%"
    >
      <tr>
        <td align="center" style="padding: 40px 20px">
          <table
            role="presentation"
            cellpadding="0"
            cellspacing="0"
            style="
              max-width: 618px;
              width: 100%;
              background-color: #fcfafa;
              border: 5px solid #000000;
              border-radius: 20px;
              overflow: hidden;
            "
          >
            <tr>
              <td style="padding: 32px 40px 48px">
                <!-- Logo (same as verification email) -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 24px">
                      <img
                        src="https://cms.pinegen.ai/uploads/logo_secondary_65fb034436.png"
                        alt="PineGen AI"
                        width="200"
                        height="54"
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
                </table>

                <!-- Heading -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 24px">
                      <h1
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 40px;
                          font-weight: 800;
                          line-height: 56px;
                          color: #767ef6;
                          text-align: center;
                        "
                      >
                        Forgot your password
                      </h1>
                    </td>
                  </tr>
                </table>

                <!-- Body text -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 32px">
                      <p
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 20px;
                          font-weight: 400;
                          line-height: 40px;
                          color: #191919;
                          text-align: center;
                          max-width: 616px;
                        "
                      >
                        To reset your password, use the verification code below.
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- OTP code -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  align="center"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 32px">
                      <table
                        role="presentation"
                        cellpadding="0"
                        cellspacing="0"
                        align="center"
                        style="margin: 0 auto"
                      >
                        <tr>
                          ${otpBoxes}
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Expiry note -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 46px">
                      <p
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 15px;
                          font-weight: 500;
                          line-height: 24px;
                          color: #191919;
                          text-align: center;
                        "
                      >
                        This code expires in 45 minutes for your security.
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- Footer disclaimer -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center">
                      <p
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 15px;
                          font-weight: 500;
                          line-height: 35px;
                          color: #736f6f;
                          text-align: center;
                          opacity: 0.9;
                        "
                      >
                        If you do not want to change your password or didn't
                        request a reset, you can ignore and delete this email.
                      </p>
                      <p
                        style="
                          margin: 12px 0 0 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 13px;
                          font-weight: 400;
                          color: #736f6f;
                          text-align: center;
                          opacity: 0.85;
                        "
                      >
                        This email was sent to ${email}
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
  `.trim();
};
