<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml"
  exclude-result-prefixes="sm xhtml">
  <xsl:output method="html" encoding="UTF-8" indent="yes" doctype-system="about:legacy-compat"/>

  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>XML Sitemap</title>
        <style type="text/css">
          :root {
            --bg: #0f1114;
            --panel: #161a20;
            --border: #2a313c;
            --text: #e6e9ef;
            --muted: #8b95a8;
            --accent: #5eead4;
          }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            font-family: system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, sans-serif;
            background: var(--bg);
            color: var(--text);
            line-height: 1.5;
            padding: 2rem clamp(1rem, 4vw, 3rem);
          }
          h1 {
            font-size: 1.35rem;
            font-weight: 600;
            margin: 0 0 0.5rem;
            letter-spacing: 0.02em;
          }
          p.lead {
            margin: 0 0 1.5rem;
            color: var(--muted);
            font-size: 0.95rem;
          }
          .wrap {
            max-width: 1200px;
            margin: 0 auto;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            background: var(--panel);
            border: 1px solid var(--border);
            border-radius: 8px;
            overflow: hidden;
            font-size: 0.875rem;
          }
          thead th {
            text-align: left;
            padding: 0.75rem 1rem;
            background: #1e242d;
            color: var(--muted);
            font-weight: 600;
            font-size: 0.7rem;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            border-bottom: 1px solid var(--border);
          }
          tbody td {
            padding: 0.65rem 1rem;
            border-top: 1px solid var(--border);
            vertical-align: top;
            word-break: break-all;
          }
          tbody tr:hover td {
            background: rgba(94, 234, 212, 0.06);
          }
          a {
            color: var(--accent);
            text-decoration: none;
          }
          a:hover { text-decoration: underline; }
          .muted { color: var(--muted); font-size: 0.8rem; }
        </style>
      </head>
      <body>
        <div class="wrap">
          <h1>XML Sitemap</h1>
          <p class="lead">This is a formatted view of the sitemap for humans. Search engines read the raw XML.</p>
          <xsl:apply-templates/>
        </div>
      </body>
    </html>
  </xsl:template>

  <xsl:template match="sm:urlset">
    <table>
      <thead>
        <tr>
          <th>URL</th>
          <th>Last modified</th>
          <th>Change freq.</th>
          <th>Priority</th>
        </tr>
      </thead>
      <tbody>
        <xsl:for-each select="sm:url">
          <tr>
            <td>
              <a href="{sm:loc}">
                <xsl:value-of select="sm:loc"/>
              </a>
              <xsl:if test="xhtml:link">
                <div class="muted" style="margin-top:0.35rem;">
                  <xsl:for-each select="xhtml:link">
                    <span>
                      <xsl:value-of select="@hreflang"/>: <xsl:value-of select="@href"/>
                    </span>
                    <xsl:if test="position() != last()"> · </xsl:if>
                  </xsl:for-each>
                </div>
              </xsl:if>
            </td>
            <td class="muted">
              <xsl:value-of select="sm:lastmod"/>
            </td>
            <td class="muted">
              <xsl:value-of select="sm:changefreq"/>
            </td>
            <td class="muted">
              <xsl:value-of select="sm:priority"/>
            </td>
          </tr>
        </xsl:for-each>
      </tbody>
    </table>
  </xsl:template>
</xsl:stylesheet>
