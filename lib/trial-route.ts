import { ROUTES } from "@/lib/routes";

/** Trial is always served at this global path (never `/us/trial`, etc.). */
export const TRIAL_PATH = ROUTES.GENERATE;

export function isTrialPathname(pathname: string): boolean {
  const p = pathname.replace(/\/+$/, "") || "/";
  return p === TRIAL_PATH || p.startsWith(`${TRIAL_PATH}/`);
}

/** Legacy regional trial URLs that should 301 to {@link TRIAL_PATH}. */
export const LEGACY_REGIONAL_TRIAL_PREFIXES = [
  "/us/trial",
  "/uk/trial",
  "/au/trial",
  "/sg/trial",
  "/ar/trial",
  "/de/trial",
  "/fr/trial",
  "/hi/trial",
  "/it/trial",
  "/zh/trial",
] as const;
