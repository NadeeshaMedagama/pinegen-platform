"use client";

import { startTransition } from "react";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { RegionCode } from "@/config/regions";
import { getRegionFromPath } from "@/config/regions";
import {
  countryToRegion,
  regionalEquivalentPath,
  shouldSkipGeoRouting,
} from "@/lib/geo/cloudflare-region";
import {
  appendRegionOverrideQuery,
  areClientCookiesEnabled,
  getCountrySwitcherUrl,
  getRegionCookie,
  getStickyManualGeoStorage,
  persistGeoPreferenceOnServer,
  setRegionCookie,
  writeStickyManualGeoStorage,
} from "@/app/lib/regionUtils";

export const GEO_BROADCAST_CHANNEL = "pinegen-geo-sync" as const;
export const GEO_TAB_SYNC_STORAGE_KEY = "pinegenGeoTabSync" as const;
export const GEO_DETECTED_SESSION_KEY = "pinegenLastDetectedRegion" as const;

const HINT_THROTTLE_MS = 30_000;

export type GeoHintResponse = {
  detectedRegion: RegionCode;
  savedRegion: RegionCode | null;
  manual: boolean;
  optOut: boolean;
  country: string | null;
};

export type GeoTabSyncMessage = {
  v: 1;
  region: RegionCode;
  manual: boolean;
  sourceTabId: string;
  ts: number;
};

let tabId: string | null = null;
let lastHintAt = 0;
let hintInFlight: Promise<GeoHintResponse | null> | null = null;

function getTabId(): string {
  if (tabId) return tabId;
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = sessionStorage.getItem("pinegenTabId");
    if (existing) {
      tabId = existing;
      return existing;
    }
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tab-${Date.now()}`;
    sessionStorage.setItem("pinegenTabId", id);
    tabId = id;
    return id;
  } catch {
    tabId = `tab-${Date.now()}`;
    return tabId;
  }
}

export function broadcastGeoTabSync(
  region: RegionCode,
  manual: boolean,
): void {
  if (typeof window === "undefined") return;

  const message: GeoTabSyncMessage = {
    v: 1,
    region,
    manual,
    sourceTabId: getTabId(),
    ts: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(GEO_BROADCAST_CHANNEL);
      channel.postMessage(message);
      channel.close();
    }
  } catch {
    // ignore
  }

  try {
    localStorage.setItem(GEO_TAB_SYNC_STORAGE_KEY, JSON.stringify(message));
  } catch {
    // ignore
  }
}

function parseTabSyncMessage(raw: string | null): GeoTabSyncMessage | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as GeoTabSyncMessage;
    if (parsed?.v !== 1 || !parsed.region) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchGeoHint(
  force = false,
): Promise<GeoHintResponse | null> {
  if (typeof window === "undefined") return null;

  const now = Date.now();
  if (!force && now - lastHintAt < HINT_THROTTLE_MS && hintInFlight) {
    return hintInFlight;
  }
  if (!force && now - lastHintAt < HINT_THROTTLE_MS) {
    return null;
  }

  const devCountry =
    process.env.NODE_ENV !== "production"
      ? new URLSearchParams(window.location.search).get("cf_country")
      : null;
  const query = devCountry
    ? `?cf_country=${encodeURIComponent(devCountry)}`
    : "";

  hintInFlight = fetch(`/api/geo/hint${query}`, {
    credentials: "same-origin",
    cache: "no-store",
  })
    .then(async (res) => {
      if (!res.ok) return null;
      lastHintAt = Date.now();
      return (await res.json()) as GeoHintResponse;
    })
    .catch(() => null)
    .finally(() => {
      hintInFlight = null;
    });

  return hintInFlight;
}

/** Reconcile localStorage sticky hint with HttpOnly cookies (server hint is truth). */
export async function reconcileStickyGeoState(
  hint: GeoHintResponse,
): Promise<void> {
  const sticky = getStickyManualGeoStorage();
  const cookieRegion = getRegionCookie();
  const cookiesEnabled = areClientCookiesEnabled();

  if (hint.optOut) {
    if (sticky) writeStickyManualGeoStorage(null, { broadcast: false });
    return;
  }

  if (hint.manual && hint.savedRegion && hint.savedRegion !== "global") {
    if (sticky !== hint.savedRegion) {
      writeStickyManualGeoStorage(hint.savedRegion, { broadcast: false });
    }
    if (cookiesEnabled && cookieRegion !== hint.savedRegion) {
      await persistGeoPreferenceOnServer(hint.savedRegion);
      setRegionCookie(hint.savedRegion);
    }
    return;
  }

  if (sticky && sticky !== "global") {
    if (cookiesEnabled) {
      await persistGeoPreferenceOnServer(sticky);
      setRegionCookie(sticky);
    }
    return;
  }

  if (!sticky && hint.manual && hint.savedRegion && hint.savedRegion !== "global") {
    writeStickyManualGeoStorage(hint.savedRegion, { broadcast: false });
  }
}

function storeDetectedRegion(region: RegionCode): void {
  try {
    sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, region);
  } catch {
    // ignore
  }
}

function readStoredDetectedRegion(): RegionCode | null {
  try {
    const value = sessionStorage.getItem(GEO_DETECTED_SESSION_KEY)?.trim();
    if (value && value in { global: 1, us: 1, uk: 1, au: 1, sg: 1, ar: 1 }) {
      return value as RegionCode;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Adapt passive (non-manual) sessions when CF-detected country changes mid-session. */
export function adaptToNetworkRegionChange(
  pathname: string,
  hint: GeoHintResponse,
  router: AppRouterInstance,
): void {
  if (hint.manual || hint.optOut || shouldSkipGeoRouting(pathname)) {
    storeDetectedRegion(hint.detectedRegion);
    return;
  }

  const pathRegion = getRegionFromPath(pathname);
  const previousDetected = readStoredDetectedRegion();

  if (!previousDetected) {
    storeDetectedRegion(hint.detectedRegion);
    return;
  }

  if (previousDetected === hint.detectedRegion) return;

  const search = typeof window !== "undefined" ? window.location.search : "";

  if (pathRegion === "global") {
    const target =
      hint.detectedRegion === "global"
        ? null
        : regionalEquivalentPath(hint.detectedRegion, pathname);
    if (target && target !== pathname) {
      startTransition(() => {
        router.push(`${target}${search}`);
      });
    }
    storeDetectedRegion(hint.detectedRegion);
    return;
  }

  if (pathRegion === previousDetected) {
    const globalPath =
      pathname.replace(new RegExp(`^/${pathRegion}`), "") || "/";
    const target =
      hint.detectedRegion === "global"
        ? globalPath
        : regionalEquivalentPath(hint.detectedRegion, globalPath);
    if (target && target !== pathname) {
      startTransition(() => {
        router.push(`${target}${search}`);
      });
    }
  }

  storeDetectedRegion(hint.detectedRegion);
}

export function applyRemoteGeoTabSync(
  message: GeoTabSyncMessage,
  pathname: string,
  router: AppRouterInstance,
): void {
  if (message.sourceTabId === getTabId()) return;
  if (shouldSkipGeoRouting(pathname)) return;

  const search = typeof window !== "undefined" ? window.location.search : "";

  if (message.manual && message.region !== "global") {
    writeStickyManualGeoStorage(message.region, { broadcast: false });
    setRegionCookie(message.region);
  } else if (message.region === "global") {
    writeStickyManualGeoStorage(null, { broadcast: false });
  }

  let targetUrl = getCountrySwitcherUrl(message.region, pathname, search);
  if (!areClientCookiesEnabled()) {
    targetUrl = appendRegionOverrideQuery(targetUrl, message.region);
  }

  const current = `${pathname}${search}`;
  if (targetUrl !== current && targetUrl !== pathname) {
    startTransition(() => {
      router.push(targetUrl);
    });
  }
}

export function subscribeGeoTabSync(
  pathname: string,
  router: AppRouterInstance,
): () => void {
  if (typeof window === "undefined") return () => {};

  const onMessage = (message: GeoTabSyncMessage) => {
    applyRemoteGeoTabSync(message, pathname, router);
  };

  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(GEO_BROADCAST_CHANNEL);
      channel.onmessage = (event: MessageEvent<GeoTabSyncMessage>) => {
        const data = event.data;
        if (data?.v === 1) onMessage(data);
      };
    }
  } catch {
    channel = null;
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== GEO_TAB_SYNC_STORAGE_KEY) return;
    const message = parseTabSyncMessage(event.newValue);
    if (message) onMessage(message);
  };

  window.addEventListener("storage", onStorage);

  return () => {
    channel?.close();
    window.removeEventListener("storage", onStorage);
  };
}

/** Dev-only: seed detected region from ?cf_country= before first hint round-trip. */
export function seedDetectedRegionFromQuery(): void {
  if (typeof window === "undefined" || process.env.NODE_ENV === "production") {
    return;
  }
  if (readStoredDetectedRegion()) return;

  const cfCountry = new URLSearchParams(window.location.search)
    .get("cf_country")
    ?.trim()
    .toUpperCase();
  if (!cfCountry) return;

  storeDetectedRegion(countryToRegion(cfCountry));
}
