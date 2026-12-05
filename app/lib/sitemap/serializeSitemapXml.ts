import type { MetadataRoute } from "next";

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDate(value: Date | string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

/**
 * Renders the same logical sitemap as Next's built-in `sitemap.ts`, with an
 * optional XSL stylesheet PI for human-readable browser output.
 */
export function serializeSitemapXml(
  entries: MetadataRoute.Sitemap,
  options: { stylesheetPath?: string } = {},
): string {
  const parts: string[] = [];
  parts.push('<?xml version="1.0" encoding="UTF-8"?>');
  if (options.stylesheetPath) {
    parts.push(
      `<?xml-stylesheet type="text/xsl" href="${escapeXml(options.stylesheetPath)}"?>`,
    );
  }
  parts.push(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  );

  for (const entry of entries) {
    parts.push("  <url>");
    parts.push(`    <loc>${escapeXml(entry.url)}</loc>`);
    const lastmod = formatDate(entry.lastModified);
    if (lastmod) {
      parts.push(`    <lastmod>${lastmod}</lastmod>`);
    }
    if (entry.changeFrequency) {
      parts.push(`    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`);
    }
    if (entry.priority !== undefined) {
      parts.push(`    <priority>${String(entry.priority)}</priority>`);
    }
    const langs = entry.alternates?.languages;
    if (langs) {
      for (const [lang, href] of Object.entries(langs)) {
        parts.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(lang)}" href="${escapeXml(href)}"/>`,
        );
      }
    }
    parts.push("  </url>");
  }

  parts.push("</urlset>");
  return parts.join("\n");
}
