/**
 * Trial device ID (identity): one UUID per device for trial credit tracking.
 * Backend uses the first it finds: header X-Trial-Device-Id or cookie trial_device_id.
 * If nothing is sent, backend falls back to IP and may set trial_device_id in the response.
 * Frontend: generate once (crypto.randomUUID()), store in cookie + localStorage,
 * send on every trial request (POST /event/trial, GET /trial/credit-balance).
 */

export const TRIAL_DEVICE_COOKIE_NAME = "trial_device_id";
export const TRIAL_DEVICE_COOKIE_MAX_AGE_SEC = 365 * 24 * 60 * 60; // 1 year

const STORAGE_KEY = TRIAL_DEVICE_COOKIE_NAME;
const COOKIE_NAME = TRIAL_DEVICE_COOKIE_NAME;
const COOKIE_MAX_AGE_SEC = TRIAL_DEVICE_COOKIE_MAX_AGE_SEC;

function getFromCookie(): string | null {
  if (typeof document === "undefined") return null;
  try {
    const cookies = document.cookie ? document.cookie.split(";") : [];
    for (const raw of cookies) {
      const [name, ...rest] = raw.split("=");
      if (name.trim() === COOKIE_NAME) {
        return decodeURIComponent(rest.join("="));
      }
    }
    return null;
  } catch {
    return null;
  }
}

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older environments
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function setCookie(id: string): void {
  if (typeof document === "undefined") return;
  try {
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=${COOKIE_MAX_AGE_SEC}; SameSite=Lax`;
  } catch {
    // Ignore cookie errors (e.g. private mode)
  }
}

/**
 * Get or create a persistent trial device ID (UUID). Uses localStorage and
 * sets a long-lived cookie so the backend can also read it if needed.
 */
export function getOrCreateTrialDeviceId(): string {
  if (typeof window === "undefined") {
    // SSR / non-browser: do not generate a persistent ID here.
    // The real, stable ID is managed on the client.
    return "";
  }
  try {
    let id = window.localStorage.getItem(STORAGE_KEY);

    // If nothing in localStorage, try cookie before generating a fresh ID
    if (!id || id.length < 30) {
      const cookieId = getFromCookie();
      if (cookieId && cookieId.length >= 30) {
        id = cookieId;
      } else {
        id = generateId();
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, id);
      } catch {
        // Ignore localStorage write errors; we'll at least have the cookie.
      }
      setCookie(id);
    } else {
      // Ensure cookie is set in case it was cleared
      setCookie(id);
    }
    return id;
  } catch {
    // localStorage access failed (e.g. privacy mode). Reuse cookie value if possible
    const cookieId = getFromCookie();
    if (cookieId && cookieId.length >= 30) {
      setCookie(cookieId);
      return cookieId;
    }
    const id = generateId();
    setCookie(id);
    return id;
  }
}

/**
 * Headers to send with every trial request so the backend can identify the
 * same device across IP changes. Prefer X-Trial-Device-Id; backend may also
 * use cookie trial_device_id if present.
 */
export function getTrialRequestHeaders(): Record<string, string> {
  if (typeof window === "undefined") {
    // Avoid sending meaningless, non-persistent IDs from SSR / server code.
    return {};
  }
  const id = getOrCreateTrialDeviceId();
  return id
    ? {
        "X-Trial-Device-Id": id,
      }
    : {};
}
