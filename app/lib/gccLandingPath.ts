import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";

export function isGccLandingPath(pathname: string | null | undefined): boolean {
  const normalized = pathname?.replace(/\/+$/, "") || "/";
  return normalized === GCC_ARABIC_LANDING_PATH;
}
