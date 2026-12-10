export type IpLocation = {
  ip?: string;
  country?: string;
  countryCode?: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  org?: string;
};

function isLocalIp(ip: string): boolean {
  if (!ip) return true;
  const trimmed = ip.trim();
  return (
    trimmed === "unknown" ||
    trimmed === "::1" ||
    trimmed === "127.0.0.1" ||
    trimmed.startsWith("::ffff:127.0.0.1")
  );
}
// t
export async function getLocationFromIp(
  ip: string | null,
  customApiUrl?: string,
): Promise<IpLocation | null> {
  try {
    // console.log("parse ip is", ip);

    if (!ip || isLocalIp(ip)) return null;

    // V3 fix: use a server-only env var (no NEXT_PUBLIC_ prefix) so this URL
    // is never embedded in the client bundle. Fall back to the legacy name for
    // backwards compatibility with existing deployments, then to the safe default.
    // The resolved URL is validated below to prevent SSRF against internal services.
    const rawApiUrl =
      customApiUrl ||
      process.env.GEOIP_API_URL ||
      process.env.NEXT_PUBLIC_IPWHO_API_URL

    // V3 fix: validate the API URL is HTTPS and not pointing at a private/internal
    // host before making the outbound request.
    let apiUrl = "http://ip-api.com/json"; // safe fallback
    try {
      const parsed = new URL(rawApiUrl);
      const isHttps = parsed.protocol === "https:";
      const hostname = parsed.hostname;
      // Block private/loopback/link-local ranges and internal hostnames
      const isPrivate =
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "0.0.0.0" ||
        hostname === "[::1]" ||
        hostname.startsWith("10.") ||
        hostname.startsWith("192.168.") ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
        hostname === "169.254.169.254"; // AWS IMDS
      if (isHttps && !isPrivate) {
        apiUrl = rawApiUrl;
      }
    } catch {
      // malformed URL - keep safe fallback
    }

    // Default 1 s - geo lookup runs in the background so we prefer fast failure
    // over stalling. Override via GEOIP_TIMEOUT_MS env var if needed.
    const timeoutMs = Number(process.env.GEOIP_TIMEOUT_MS) || 1000;
    const response = await fetch(`${apiUrl}/${encodeURIComponent(ip)}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    // console.log("apiUrl is", `${apiUrl}/${encodeURIComponent(ip)}`);
    // console.log("response is", response);
    if (!response.ok) return null;
    const data: any = await response.json();

    // ipwho.is uses success: true/false in response
    if (!data || data.success === false) return null;

    // V4 fix: truncate all string fields from the external API response before
    // storing in MongoDB. A malicious or compromised GeoIP provider cannot
    // write oversized documents or inject excessively long strings.
    const truncate = (val: unknown, max: number): string | undefined => {
      if (typeof val !== "string" || val.length === 0) return undefined;
      return val.slice(0, max);
    };

    const rawTimezone =
      typeof data.timezone === "object" && data.timezone !== null
        ? data.timezone.id
        : typeof data.timezone === "string"
        ? data.timezone
        : undefined;

    const location: IpLocation = {
      country: truncate(data.country, 60),
      countryCode: truncate(data.country_code || data.countryCode, 10),
      region: truncate(data.region || data.regionName, 80),
      city: truncate(data.city, 80),
      latitude: typeof data.latitude === "number" ? data.latitude : (typeof data.lat === "number" ? data.lat : undefined),
      longitude: typeof data.longitude === "number" ? data.longitude : (typeof data.lon === "number" ? data.lon : undefined),
      timezone: truncate(rawTimezone || data.timezone, 50),
      org: truncate(data.connection?.isp || data.connection?.org || data.isp || data.org, 120),
    };

    return location;
  } catch (error) {
    // console.error("GeoIP Error:", error);
    // Fail open: do not block flows if geo lookup fails
    return null;
  }
}
