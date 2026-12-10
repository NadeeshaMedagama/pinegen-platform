"use client";

import { useEffect, useMemo, useRef, useState, type FC } from "react";
import getConfig from "@/app/utils/config";
import {
  getCurrentUTMParams,
  convertUTMParamsToDBFormat,
  getUTMFromStorage,
} from "@/lib/utmUtils";
import { isIOSSafari } from "@/lib/browserUtils";

const IFRAME_NAME = "google-auth-session-iframe";

interface IdConfiguration {
  client_id: string;
  auto_select?: boolean;
  callback?: (response: { credential?: string }) => void;
  login_uri?: string;
  ux_mode?: "popup" | "redirect";
  state?: string;
  context?: string;
  use_fedcm_for_prompt?: boolean;
  use_fedcm_for_button?: boolean;
}

function getGoogleGsi(): any {
  return (window as unknown as { google?: any }).google;
}

/** GIS allows only one `initialize()` per page; delegate to the active button instance. */
let gsiSdkInitialized = false;
let lastSafariOauthReturnUrl = "";
const gsiCredentialHandlers: {
  onCredential: (credential: string) => void;
  onMissingCredential: () => void;
} = {
  onCredential: () => {},
  onMissingCredential: () => {},
};

export interface GoogleIdentitySignInProps {
  disabled?: boolean;
  postAuthReturnPath: string;
  onBusyChange: (busy: boolean) => void;
  onFlowError: (message: string) => void;
  onAttemptRegistered: (attemptId: string) => void;
  /** Hidden iframe target for POST so the host modal does not navigate away */
  embedSessionInIframe: boolean;
}

function newAttemptId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Multicolor G next to wording per Google branding guidance */
function GoogleMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

/** Embeds GIS “Sign in with Google” (official standard button) - one click opens Google’s picker, no /auth/google hop. */
const GoogleIdentitySignIn: FC<GoogleIdentitySignInProps> = ({
  disabled = false,
  postAuthReturnPath,
  onBusyChange,
  onFlowError,
  onAttemptRegistered,
  embedSessionInIframe,
}) => {
  const [isReady, setIsReady] = useState(false);
  const [uiRevealed, setUiRevealed] = useState(false);
  const [internalError, setInternalError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const widthMeasureRef = useRef<HTMLDivElement>(null);
  const revealCleanupRef = useRef<(() => void) | null>(null);
  const layoutRetryRef = useRef(0);
  const attemptIdRef = useRef(newAttemptId());

  const bridgeUrl = useMemo(() => {
    const id = attemptIdRef.current;
    return `/auth/google/complete?returnUrl=${encodeURIComponent(postAuthReturnPath)}&attemptId=${encodeURIComponent(id)}`;
  }, [postAuthReturnPath]);

  /** Full-page auth posts the final path; iframe/modal uses complete bridge + postMessage. */
  const oauthReturnUrl = useMemo(
    () => (embedSessionInIframe ? bridgeUrl : postAuthReturnPath),
    [embedSessionInIframe, bridgeUrl, postAuthReturnPath],
  );

  useEffect(() => {
    onAttemptRegistered(attemptIdRef.current);
  }, [onAttemptRegistered]);

  const passthroughData = useMemo(() => {
    const keys = [
      "anonId",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "utmSource",
      "utmMedium",
      "utmCampaign",
      "utmTerm",
      "utmContent",
    ] as const;
    const data: Record<string, string> = {};
    const anonId =
      typeof localStorage !== "undefined"
        ? localStorage.getItem("anonChatId")
        : null;
    if (anonId) data.anonId = anonId;
    const latestStored = getUTMFromStorage();
    const latestUrl = getCurrentUTMParams();
    const merged: Record<string, string> = { ...latestStored, ...latestUrl };
    const dbParams = convertUTMParamsToDBFormat(merged);
    const hasAny = Object.values(merged).some(
      (v) => typeof v === "string" && v.length > 0,
    );
    if (!hasAny) {
      merged.utm_source = "organic";
      dbParams.utmSource = "organic";
    }
    keys.forEach((k) => {
      if (k === "anonId") return;
      const v = merged[k];
      if (typeof v === "string" && v.length > 0) data[k] = v;
    });
    Object.entries(dbParams).forEach(([k, v]) => {
      if (typeof v === "string" && v.length > 0) data[k] = v;
    });
    return data;
  }, []);

  // Save authentication parameters to a cookie for Safari redirect flow
  useEffect(() => {
    if (!isIOSSafari()) return;

    const state = {
      returnUrl: oauthReturnUrl,
      ...passthroughData,
    };
    document.cookie = `google_auth_state=${encodeURIComponent(JSON.stringify(state))}; path=/; max-age=3600; SameSite=None; Secure`;
  }, [oauthReturnUrl, passthroughData]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let submitTimeoutId: number | undefined;

    const clientId = getConfig().GOOGLE_CLIENT_ID;
    if (!clientId) {
      const msg =
        "Google sign-in is not configured. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to your environment.";
      setInternalError(msg);
      onFlowError(msg);
      return;
    }

    const scheduleReveal = (root: HTMLElement) => {
      revealCleanupRef.current?.();
      let finished = false;
      const timeoutIds: number[] = [];
      const observers: MutationObserver[] = [];

      const clearTimersAndObservers = () => {
        timeoutIds.forEach((id) => window.clearTimeout(id));
        timeoutIds.length = 0;
        observers.forEach((o) => o.disconnect());
        observers.length = 0;
      };

      const dispose = () => {
        if (finished) return;
        finished = true;
        clearTimersAndObservers();
        revealCleanupRef.current = null;
      };

      const reveal = () => {
        if (finished) return;
        finished = true;
        clearTimersAndObservers();
        revealCleanupRef.current = null;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setUiRevealed(true));
        });
      };

      revealCleanupRef.current = dispose;

      let iframeArmed = false;
      const armIframe = (iframe: HTMLIFrameElement) => {
        const fallback = window.setTimeout(reveal, 980);
        timeoutIds.push(fallback);
        const onLoad = () => {
          const idx = timeoutIds.indexOf(fallback);
          if (idx >= 0) {
            window.clearTimeout(fallback);
            timeoutIds.splice(idx, 1);
          }
          timeoutIds.push(window.setTimeout(reveal, 180));
        };
        iframe.addEventListener("load", onLoad, { once: true });
      };

      const tryAttachIframe = () => {
        if (iframeArmed) return true;
        const iframe = root.querySelector("iframe");
        if (!iframe) return false;
        iframeArmed = true;
        armIframe(iframe);
        return true;
      };

      if (!tryAttachIframe()) {
        const mo = new MutationObserver(() => {
          if (tryAttachIframe()) {
            mo.disconnect();
            const i = observers.indexOf(mo);
            if (i >= 0) observers.splice(i, 1);
          }
        });
        observers.push(mo);
        mo.observe(root, { childList: true, subtree: true });
      }

      timeoutIds.push(window.setTimeout(reveal, 1350));
    };

    const submitCredential = (credential: string) => {
      onBusyChange(true);
      setInternalError("");
      const form = document.createElement("form");
      form.method = "POST";
      form.action = "/api/auth/google";
      form.style.display = "none";
      if (embedSessionInIframe) {
        form.target = IFRAME_NAME;
      }

      const appendField = (name: string, value: string) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      };

      appendField("credential", credential);
      appendField("returnUrl", oauthReturnUrl);
      Object.entries(passthroughData).forEach(([k, v]) => appendField(k, v));

      document.body.appendChild(form);
      if (embedSessionInIframe) {
        // Targeting the hidden iframe - no full-page teardown, submit immediately.
        form.submit();

        let messageHandler: (event: MessageEvent) => void;

        submitTimeoutId = window.setTimeout(() => {
          onBusyChange(false);
          const msg = "Google sign-in is taking too long or failed. Please try again.";
          setInternalError(msg);
          onFlowError(msg);
          if (messageHandler) {
            window.removeEventListener("message", messageHandler);
          }
        }, 15000);

        messageHandler = (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          const data = event.data as any;
          if (data?.type === "GOOGLE_AUTH_COMPLETED" || data?.type === "GOOGLE_AUTH_CANCELLED") {
            if (submitTimeoutId !== undefined) window.clearTimeout(submitTimeoutId);
            window.removeEventListener("message", messageHandler);
          }
        };
        window.addEventListener("message", messageHandler);
      } else {
        // Full-page navigation: defer submission by enough time for Framer Motion's
        // exit animation (300 ms easeOut) to complete before the DOM is torn down.
        // Without this delay, React's reconciler calls removeChild() on nodes that
        // the browser has already destroyed, throwing an intermittent TypeError that
        // poisons the React event queue and prevents subsequent navigations.
        const ANIMATION_DRAIN_MS = 350;
        window.setTimeout(() => {
          try {
            form.submit();
          } catch {
            // The page may already be navigating away - safe to ignore.
          }
        }, ANIMATION_DRAIN_MS);
      }
  };

    gsiCredentialHandlers.onCredential = submitCredential;
    gsiCredentialHandlers.onMissingCredential = () => {
      onBusyChange(false);
      const msg = "Google sign-in failed. Please try again.";
      setInternalError(msg);
      onFlowError(msg);
    };

    const ensureGsiInitialized = (google: any) => {
      // Bypass early return if on Safari and the oauthReturnUrl state has changed
      if (gsiSdkInitialized) {
        if (!isIOSSafari()) return;
        if (lastSafariOauthReturnUrl === oauthReturnUrl) return;
      }
      gsiSdkInitialized = true;
      if (isIOSSafari()) {
        lastSafariOauthReturnUrl = oauthReturnUrl;
      }

      const initParams: IdConfiguration = {
        client_id: clientId,
        auto_select: false,
        use_fedcm_for_prompt: false,
        // FedCM button uses a bright “Continue as” card; classic iframe respects theme/shape.
        use_fedcm_for_button: false,
        state: encodeURIComponent(
          JSON.stringify({
            returnUrl: oauthReturnUrl,
            ...passthroughData,
          }),
        ),
      };

      if (isIOSSafari()) {
        // GIS redirect flow requires absolute URL for login_uri (must match registered redirect URI exactly)
        const absoluteLoginUri = `${window.location.origin}/api/auth/google`;
        
        initParams.ux_mode = "redirect";
        initParams.login_uri = absoluteLoginUri;
      } else {
        initParams.callback = (response: { credential?: string }) => {
          if (!response?.credential) {
            gsiCredentialHandlers.onMissingCredential();
            return;
          }
          gsiCredentialHandlers.onCredential(response.credential);
        };
      }

      google.accounts.id.initialize(initParams);
    };

    const mountOrUpdateButton = () => {
      const google = getGoogleGsi();
      const mountEl = containerRef.current;
      if (!google?.accounts?.id || !mountEl) return;

      const widthHost =
        mountEl.parentElement?.parentElement ?? mountEl.parentElement;
      let measuredW =
        widthMeasureRef.current?.getBoundingClientRect().width ||
        widthHost?.getBoundingClientRect().width ||
        mountEl.getBoundingClientRect().width;
      if (measuredW < 80) {
        layoutRetryRef.current += 1;
        if (layoutRetryRef.current < 48) {
          requestAnimationFrame(() => mountOrUpdateButton());
          return;
        }
        measuredW = 384;
      }

      ensureGsiInitialized(google);

      mountEl.innerHTML = "";
      const rowW =
        widthMeasureRef.current?.getBoundingClientRect().width ||
        widthHost?.getBoundingClientRect().width ||
        measuredW;
      // Extra px so the embedded G mark is not clipped; sizing rules from GIS personalized-button UX guide.
      const innerWidthPx = Math.min(400, Math.max(240, Math.round(rowW + 12)));

      google.accounts.id.renderButton(mountEl, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "left",
        width: String(innerWidthPx),
      });
      setIsReady(true);
      setUiRevealed(false);
      scheduleReveal(mountEl);
    };

    if (getGoogleGsi()?.accounts?.id) {
      mountOrUpdateButton();
      return;
    }

    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    ) as HTMLScriptElement | null;

    if (existing) {
      const interval = window.setInterval(() => {
        if (getGoogleGsi()?.accounts?.id) {
          window.clearInterval(interval);
          mountOrUpdateButton();
        }
      }, 100);
      const timeout = window.setTimeout(
        () => window.clearInterval(interval),
        8000,
      );
      return () => {
        window.clearInterval(interval);
        window.clearTimeout(timeout);
        if (submitTimeoutId !== undefined) window.clearTimeout(submitTimeoutId);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = mountOrUpdateButton;
    script.onerror = () => {
      const msg = "Unable to load Google sign-in. Please try again.";
      setInternalError(msg);
      onFlowError(msg);
    };
    document.head.appendChild(script);

    return () => {
      revealCleanupRef.current?.();
      revealCleanupRef.current = null;
      if (submitTimeoutId !== undefined) window.clearTimeout(submitTimeoutId);
    };
  }, [
    bridgeUrl,
    embedSessionInIframe,
    oauthReturnUrl,
    onBusyChange,
    onFlowError,
    passthroughData,
  ]);

  const chromeClass =
    "relative w-full h-[48px] sm:h-[50px] min-w-0 rounded-[10px] bg-transparent overflow-hidden " +
    "flex items-center justify-center";

  return (
    <div ref={widthMeasureRef} className="w-full min-w-0">
      {embedSessionInIframe && (
        <iframe
          name={IFRAME_NAME}
          title="Google sign-in session"
          className="fixed w-px h-px -z-10 opacity-0 pointer-events-none border-0 left-0 top-0"
          aria-hidden
        />
      )}
      <div
        className={`${chromeClass}${disabled ? " opacity-50 pointer-events-none" : ""}`}
      >
        <div className="relative z-[2] h-[48px] sm:h-[50px] w-full">
          <div className="relative mx-auto h-[48px] sm:h-[50px] w-full max-w-full overflow-hidden rounded-[10px]">
            <div
              className={`absolute inset-0 z-[1] flex h-[48px] sm:h-[50px] items-center justify-center ${
                uiRevealed || Boolean(internalError)
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none"
              }`}
            >
              <div
                ref={containerRef}
                className={
                  "flex w-full min-w-0 cursor-pointer items-center justify-center leading-[0] scale-y-[1.25] " +
                  "[&>div]:!m-0 [&>div]:flex [&>div]:min-w-0 [&>div]:w-full [&>div]:max-w-full [&>div]:justify-center [&>div]:leading-[0] " +
                  "[&_iframe]:!m-0 [&_iframe]:block [&_iframe]:max-w-full [&_iframe]:border-0 [&_iframe]:align-middle"
                }
              />
            </div>
            <div
              className="pointer-events-none absolute inset-0 z-[2] flex h-[48px] sm:h-[50px] items-center justify-center gap-3 bg-white hover:bg-white/95 transition-colors rounded-[10px]"
              aria-hidden
            >
              <GoogleMark className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]" />
              <span className="text-[15px] sm:text-[16px] font-semibold text-[#111318] whitespace-nowrap">
                Continue with Google
              </span>
            </div>
          </div>
        </div>
      </div>

      {internalError && (
        <p className="text-xs text-center text-red-400 mt-2">{internalError}</p>
      )}
    </div>
  );
};

export default GoogleIdentitySignIn;
