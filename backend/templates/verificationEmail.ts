export const verificationEmailTemplate = (verificationLink: string) => {
  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify your email - PineGen AI</title>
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
      img {
        max-width: 100%;
        height: auto;
      }
      .arrow-light {
        display: inline-block !important;
      }
      .arrow-dark {
        display: none !important;
      }
      @media (prefers-color-scheme: dark) {
        .arrow-light {
          display: none !important;
        }
        .arrow-dark {
          display: inline-block !important;
        }
      }
      @media screen and (max-width: 600px) {
        .outer-pad {
          padding: 24px 16px !important;
        }
        .card-table {
          border-radius: 16px !important;
          border-width: 3px !important;
        }
        .card-pad {
          padding: 24px 20px 32px !important;
        }
        .email-heading {
          font-size: 26px !important;
          line-height: 1.3 !important;
          padding-bottom: 16px !important;
        }
        .body-text {
          font-size: 16px !important;
          line-height: 1.5 !important;
          padding-bottom: 32px !important;
        }
        .btn-cell {
          padding-bottom: 32px !important;
        }
        .cta-btn {
          display: block !important;
          width: 100% !important;
          max-width: 280px !important;
          margin: 0 auto !important;
          font-size: 16px !important;
          padding: 14px 20px !important;
          box-sizing: border-box !important;
        }
        .footer-text {
          font-size: 14px !important;
          line-height: 1.5 !important;
        }
        .logo-cell {
          padding-bottom: 20px !important;
        }
        .logo-img {
          max-width: 180px !important;
          width: 180px !important;
        }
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
        <td align="center" class="outer-pad" style="padding: 40px 20px">
          <table
            role="presentation"
            cellpadding="0"
            cellspacing="0"
            class="card-table"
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
              <td class="card-pad" style="padding: 32px 40px 48px">
                <!-- Logo (full logo with name – centered) -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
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
                </table>

                <!-- Heading -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" class="email-heading" style="padding-bottom: 24px">
                      <h1
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 30px;
                          font-weight: 800;
                          line-height: 1.2;
                          color: #767ef6;
                          text-align: center;
                        "
                      >
                        Please verify your email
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
                    <td align="center" class="body-text" style="padding-bottom: 64px">
                      <p
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 20px;
                          font-weight: 400;
                          line-height: 1.5;
                          color: #191919;
                          text-align: center;
                          max-width: 616px;
                        "
                      >
                        To use PineGen AI, click the verification button. This
                        helps your account secure.
                      </p>
                    </td>
                  </tr>
                </table>

                <!-- CTA Button  -->
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                >
                  <tr>
                    <td align="center" class="btn-cell" style="padding-bottom: 46px">
                      <a
                        href="${verificationLink}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="cta-btn"
                        style="
                          display: inline-block;
                          font-family:
                            Sora, Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 18px;
                          font-weight: 600;
                          line-height: 24px;
                          color: #ffffff;
                          background-color: #3541ed;
                          border-radius: 24px;
                          padding: 16px 24px;
                          text-align: center;
                        "
                      >
                        Verify my account
                        <img
                          src="https://cms.pinegen.ai/uploads/right_arrow_1_7e09e77e57.png"
                          alt=""
                          width="20"
                          height="20"
                          class="arrow-light"
                          style="
                            display: inline-block;
                            vertical-align: middle;
                            margin-left: 6px;
                            border: 0;
                          "
                        />
                        <img
                          src="https://cms.pinegen.ai/uploads/right_arrow_c8ad408533.png"
                          alt=""
                          width="20"
                          height="20"
                          class="arrow-dark"
                          style="
                            display: none;
                            vertical-align: middle;
                            margin-left: 6px;
                            border: 0;
                          "
                        />
                      </a>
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
                        class="footer-text"
                        style="
                          margin: 0;
                          font-family: Inter, &quot;Segoe UI&quot;, sans-serif;
                          font-size: 15px;
                          font-weight: 500;
                          line-height: 1.5;
                          color: #736f6f;
                          text-align: center;
                          opacity: 0.9;
                        "
                      >
                        If you didn't create an account or request email
                        verification, you can safely ignore and delete this
                        email.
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
