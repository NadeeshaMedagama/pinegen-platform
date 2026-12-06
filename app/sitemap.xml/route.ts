import { getSitemapEntries } from "@/app/lib/sitemap/getSitemapEntries";
import { serializeSitemapXml } from "@/app/lib/sitemap/serializeSitemapXml";

export const revalidate = 300;

export async function GET() {
  const entries = await getSitemapEntries();
  const xml = serializeSitemapXml(entries, { stylesheetPath: "/sitemap.xsl" });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
    },
  });
}
