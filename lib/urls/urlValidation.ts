import { z } from "zod";
import { getPublicSiteOrigin } from "@/lib/publicSiteUrl";

const ALLOWED_DOMAINS = [
  "pinegen.ai",
  "www.pinegen.ai",
  "qa.pinegen.ai",
];

// Helper to determine if a domain is allowed (including localhost for dev)
const isAllowedDomain = (hostname: string) => {
  if (process.env.NODE_ENV !== "production" && (hostname === "localhost" || hostname === "127.0.0.1")) {
    return true;
  }
  return ALLOWED_DOMAINS.includes(hostname) || hostname.endsWith(".pinegen.ai");
};

/**
 * Validates that a generated URL is safe for publishing.
 * It ensures the URL uses HTTPS (except local), is on an allowed domain,
 * and does not contain open redirect patterns like ?target=
 */
export const SafeUrlSchema = z.string().superRefine((val, ctx) => {
  try {
    // We try to parse it as an absolute URL. 
    // If it's relative, we prepend the site origin to validate its structure.
    const isAbsolute = /^https?:\/\//i.test(val);
    const urlObj = isAbsolute ? new URL(val) : new URL(val, getPublicSiteOrigin());

    // Enforce HTTPS in production
    if (process.env.NODE_ENV === "production" && urlObj.protocol !== "https:") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Published links must use HTTPS",
      });
      return;
    }

    // Verify domain is trusted
    if (!isAllowedDomain(urlObj.hostname)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Domain ${urlObj.hostname} is not allowed for published links`,
      });
      return;
    }

    // Block suspicious query parameters used for open redirects
    const suspiciousParams = ["target", "redirect", "url", "next", "returnTo", "dest", "destination"];
    for (const param of suspiciousParams) {
      if (urlObj.searchParams.has(param)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Query parameter '${param}' is not allowed in published links due to security risks`,
        });
        return;
      }
    }

  } catch (error) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Invalid URL format",
    });
  }
});

/**
 * Safely generates and validates a published link.
 * Throws an error if the URL is deemed unsafe.
 */
export function generateSafePublishedUrl(pathOrUrl: string): string {
  const result = SafeUrlSchema.safeParse(pathOrUrl);
  if (!result.success) {
    throw new Error(`Unsafe URL generated: ${result.error.issues[0]?.message || result.error.message}`);
  }
  
  // Normalize to absolute URL for published links
  const isAbsolute = /^https?:\/\//i.test(result.data);
  const finalUrl = isAbsolute ? new URL(result.data) : new URL(result.data, getPublicSiteOrigin());
  
  return finalUrl.toString();
}
