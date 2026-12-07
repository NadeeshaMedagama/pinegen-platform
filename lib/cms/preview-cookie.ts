/** Whether CMS preview cookies should use the Secure flag for this request. */
export function cmsPreviewCookieSecure(req: Request): boolean {
  const forwarded = req.headers.get("x-forwarded-proto")?.trim().toLowerCase();
  if (forwarded) return forwarded === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}
