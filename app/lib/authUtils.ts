import { useState, useEffect, useRef } from "react";
import { ROUTES } from "@/lib/routes";

export interface AuthState {
  isAuthenticated: boolean;
  user: {
    email: string;
    profileName?: string;
    package?: string;
    links?: {
      tradingview: string;
      telegram: string;
      github: string;
      website: string;
    };
  } | null;
}

// ---------------------------------------------------------------------------
// Module-level auth result cache
// A single network round-trip result is reused for AUTH_CACHE_TTL_MS across
// all useAuthCheck() callers in the same browser session. This prevents the
// repeated /api/auth/user fetches that caused the blank-header flash on every
// client-side navigation.
// ---------------------------------------------------------------------------

const AUTH_CACHE_TTL_MS = 30_000; // 30 seconds

interface AuthCacheEntry {
  result: {
    isAuthenticated: boolean;
    status: "valid" | "expired" | "error" | "unknown";
    user: AuthState["user"];
  };
  fetchedAt: number;
}

let _authCache: AuthCacheEntry | null = null;
// A single in-flight promise shared across concurrent callers so we never
// fire more than one /api/auth/user request simultaneously.
let _authInflight: Promise<AuthCacheEntry["result"]> | null = null;

/** Returns the cached auth result if it is still fresh, otherwise null. */
function getCachedAuth(): AuthCacheEntry["result"] | null {
  if (!_authCache) return null;
  if (Date.now() - _authCache.fetchedAt > AUTH_CACHE_TTL_MS) {
    _authCache = null;
    return null;
  }
  return _authCache.result;
}

/**
 * Invalidate the auth cache immediately.
 * Call this after login, logout, or token refresh so the next consumer
 * always gets a fresh result from the server.
 */
export function invalidateAuthCache(): void {
  _authCache = null;
  _authInflight = null;
}

// ---------------------------------------------------------------------------

/**
 * Check if user has auth token in cookies
 */
export function hasAuthToken(): boolean {
  if (typeof window === "undefined") return false;

  // More robust cookie checking
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (
      name === "auth_token" &&
      value &&
      value !== "" &&
      value !== "undefined"
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Safely fetch user authentication data with proper error handling
 * Uses progressive fallback approach for production environments
 * Supports request cancellation via AbortSignal
 */
export async function fetchUserAuth(
  forceCheck: boolean = false,
  signal?: AbortSignal
): Promise<{
  isAuthenticated: boolean;
  status: "valid" | "expired" | "error" | "unknown";
  user: AuthState["user"];
}> {
  // Default unauthenticated state
  const defaultState = {
    isAuthenticated: false,
    status: "unknown" as const,
    user: null,
  };

  try {
    // Check if we're in browser environment
    if (typeof window === "undefined") {
      return defaultState;
    }


    // Make authenticated request with enhanced error handling
    const res = await fetch("/api/auth/user", {
      method: "GET",
      credentials: "include", // Ensure cookies are sent
      signal, // Support request cancellation
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Accept: "application/json",
      },
    });

    if (res.ok) {
      const data = await res.json();
      if (data.user?.email) {
        return {
          isAuthenticated: true,
          status: "valid",
          user: {
            email: data.user.email,
            profileName: data.user.profileName || "",
            package: data.user.package || "",
            links: data.user.links || {
              tradingview: "",
              telegram: "",
              github: "",
              website: "",
            },
          },
        };
      }
      // API returns 200 with user: null when unauthenticated/expired (avoids 401 in console)
      const status = data.status === "expired" ? "expired" : "unknown";
      const isPublicAuthPage = typeof window !== "undefined" &&
        (window.location.pathname === "/login" ||
         window.location.pathname === "/register");

      if (status === "expired") {
        const refreshToken = document.cookie
          .split("; ")
          .find((row) => row.startsWith("refresh_token="))
          ?.split("=")[1];

        if (refreshToken) {
          try {
            const refreshRes = await fetch("/api/auth/refresh", {
              method: "POST",
              credentials: "include",
              signal,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ refreshToken }),
            });

            if (refreshRes.ok) {
              // Invalidate cache before recursive re-check so we get a fresh result
              invalidateAuthCache();
              return fetchUserAuth(forceCheck, signal);
            }
          } catch {
            // Refresh failed; treat as expired
          }
        }

        if (typeof window !== "undefined" && !isPublicAuthPage) {
          window.dispatchEvent(new CustomEvent("auth-expired"));
        }
      }

      return { ...defaultState, status };
    }

    // Non-200 response (e.g. 500)
    return { ...defaultState, status: "error" };
  } catch (error: any) {
    // Handle AbortError (request cancelled)
    if (error?.name === "AbortError") {
      return { ...defaultState, status: "unknown" };
    }

    // Network error or other issue
    console.warn("Auth check failed:", error);
    return { ...defaultState, status: "error" };
  }
}

/**
 * Fetch auth with module-level caching and in-flight deduplication.
 * Multiple concurrent callers share a single network request and a 30-second
 * cached result, eliminating redundant API hits during navigation.
 */
async function fetchUserAuthCached(
  signal?: AbortSignal
): Promise<AuthCacheEntry["result"]> {
  // Return still-fresh cached result immediately (no network, no loading state)
  const cached = getCachedAuth();
  if (cached) return cached;

  // Deduplicate: if a fetch is already in flight, share it
  if (_authInflight) return _authInflight;

  _authInflight = fetchUserAuth(false, signal).then((result) => {
    // Only store positive/valid responses and "unknown" (unauthenticated).
    // Never cache errors so the next call retries the network.
    if (result.status !== "error") {
      _authCache = { result, fetchedAt: Date.now() };
    }
    _authInflight = null;
    return result;
  }).catch((err) => {
    _authInflight = null;
    throw err;
  });

  return _authInflight;
}

/**
 * Clear authentication state and redirect to login
 */
export function clearAuthAndRedirect(router: any) {
  invalidateAuthCache();
  if (typeof window !== "undefined") {
    localStorage.removeItem("chatUserId");
    sessionStorage.clear();
  }
  router.push(ROUTES.LOGIN);
}

/**
 * Hook for checking authentication with minimal API calls.
 * Uses module-level caching so multiple instances (Header, GetStartedButton,
 * StartFreeTrialButton, etc.) share a single network request per TTL window.
 * Starts with isLoading: false when a fresh cache entry is available, which
 * eliminates the blank-header/blank-button flash during client-side navigation.
 */
export function useAuthCheck() {
  // Derive the optimistic initial state from the cache so the very first
  // render is correct and isLoading can start as false.
  const cachedAtInit = getCachedAuth();
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: cachedAtInit?.isAuthenticated ?? false,
    user: cachedAtInit?.user ?? null,
  });
  // If we already have a fresh cached result, start with isLoading = false so
  // the caller renders the real UI immediately without waiting for useEffect.
  const [isLoading, setIsLoading] = useState(!cachedAtInit);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // If the cache was already fresh at component mount we still want to
    // ensure we re-validate in the background, but we do NOT block the UI.
    const cachedNow = getCachedAuth();
    if (cachedNow) {
      // Update state with the cached result in case it changed since render
      setAuthState({
        isAuthenticated: cachedNow.isAuthenticated,
        user: cachedNow.user,
      });
      setIsLoading(false);
      return;
    }

    // Cancel any previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    async function checkAuth() {
      setIsLoading(true);
      try {
        const result = await fetchUserAuthCached(abortController.signal);
        if (!abortController.signal.aborted) {
          setAuthState({
            isAuthenticated: result.isAuthenticated,
            user: result.user,
          });
        }
      } catch (error: any) {
        if (error?.name !== "AbortError") {
          console.error("Auth check error:", error);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    checkAuth();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return { ...authState, isLoading };
}
