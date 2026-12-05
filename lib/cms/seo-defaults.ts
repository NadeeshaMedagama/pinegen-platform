/** Default canonical path segments (relative to site origin) when CMS override is empty. */
export function defaultHomeCanonicalPath(locale: string): string {
  const loc = locale.trim().toLowerCase();
  return loc === "en" ? "/" : `/${loc}`;
}

export function defaultPricingCanonicalPath(locale: string): string {
  const loc = locale.trim().toLowerCase();
  return loc === "en" ? "/pricing" : `/${loc}/pricing`;
}
