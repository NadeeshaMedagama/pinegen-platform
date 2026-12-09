/** Sync with the project id embedded in `app/components/TrackingScripts.tsx`. */
export const MICROSOFT_CLARITY_PROJECT_ID = "sv27iva0en";

/** Dispatched from `ClarityBridge` when Clarity player metadata is available. */
export const CLARITY_RECORDING_URL_EVENT = "pinegen:clarity-recording-url";

/** Shape sent to OpenPanel - short IDs help when the full URL field overflows in the UI. */
export type ClarityRecordingMeta = {
  microsoft_clarity_recording_url: string;
  microsoft_clarity_project_recordings_url: string;
  microsoft_clarity_project_id: string;
  microsoft_clarity_player_user_id: string;
  microsoft_clarity_player_session_id: string;
};

type ClarityMetadataPayload = {
  projectId?: string;
  userId?: string;
  sessionId?: string;
};

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function toSafePathSegment(value: string): string {
  return encodeURIComponent(String(value).trim());
}

function buildPlayerUrl(projectId: string, userId: string, sessionId: string) {
  return `https://clarity.microsoft.com/player/${toSafePathSegment(projectId)}/${toSafePathSegment(userId)}/${toSafePathSegment(sessionId)}`;
}

function buildProjectRecordingsUrl(projectId: string) {
  return `https://clarity.microsoft.com/projects/view/${toSafePathSegment(projectId)}/impressions?date=Last%203%20days&view=allRecordings&list=1`;
}

function firstToken(value: string): string {
  // Clarity cookie separators vary by runtime and may appear as "|" or "^".
  return (value.split(/[|^]/)[0] ?? value).trim();
}

/**
 * Clarity cookies resolved to player URL and short parts (for cramped analytics UIs).
 */
export function getClarityRecordingMetaFromCookies(): ClarityRecordingMeta | null {
  const clck = getCookie("_clck");
  const clsk = getCookie("_clsk");
  if (!clck || !clsk) return null;

  const userId = firstToken(clck);
  const sessionId = firstToken(clsk);
  if (!userId || !sessionId) return null;

  return {
    microsoft_clarity_recording_url: buildPlayerUrl(
      MICROSOFT_CLARITY_PROJECT_ID,
      userId,
      sessionId,
    ),
    microsoft_clarity_project_recordings_url: buildProjectRecordingsUrl(
      MICROSOFT_CLARITY_PROJECT_ID,
    ),
    microsoft_clarity_project_id: MICROSOFT_CLARITY_PROJECT_ID,
    microsoft_clarity_player_user_id: userId,
    microsoft_clarity_player_session_id: sessionId,
  };
}

function getClarityRecordingMetaFromRuntime(
  onReady: (meta: ClarityRecordingMeta | null) => void,
): void {
  if (typeof window === "undefined") {
    onReady(null);
    return;
  }

  const clarityFn = (
    window as Window & {
      clarity?: (
        action: "metadata",
        cb: (payload: ClarityMetadataPayload) => void,
      ) => void;
    }
  ).clarity;

  if (typeof clarityFn !== "function") {
    onReady(null);
    return;
  }

  try {
    clarityFn("metadata", (payload) => {
      const projectId = String(
        payload?.projectId || MICROSOFT_CLARITY_PROJECT_ID,
      ).trim();
      const userId = String(payload?.userId || "").trim();
      const sessionId = String(payload?.sessionId || "").trim();
      if (!projectId || !userId || !sessionId) {
        onReady(null);
        return;
      }
      onReady({
        microsoft_clarity_recording_url: buildPlayerUrl(
          projectId,
          userId,
          sessionId,
        ),
        microsoft_clarity_project_recordings_url:
          buildProjectRecordingsUrl(projectId),
        microsoft_clarity_project_id: projectId,
        microsoft_clarity_player_user_id: userId,
        microsoft_clarity_player_session_id: sessionId,
      });
    });
  } catch {
    onReady(null);
  }
}

/**
 * Direct link to this visitor's recording in Microsoft Clarity (when cookies are set).
 */
export function getClarityRecordingUrlFromCookies(): string | null {
  return (
    getClarityRecordingMetaFromCookies()?.microsoft_clarity_recording_url ??
    null
  );
}

export type SubscribeClarityRecordingUrlOptions = {
  /** Total time to keep checking for Clarity cookies. */
  timeoutMs?: number;
  intervalMs?: number;
};

/**
 * Resolves once `_clck` / `_clsk` exist (Clarity loads asynchronously, often after `lazyOnload`).
 */
export function subscribeClarityRecordingUrl(
  onReady: (meta: ClarityRecordingMeta) => void,
  options?: SubscribeClarityRecordingUrlOptions,
): () => void {
  const timeoutMs = options?.timeoutMs ?? 90_000;
  const intervalMs = options?.intervalMs ?? 400;

  let disposed = false;
  let done = false;

  const resolveOnce = (meta: ClarityRecordingMeta | null) => {
    if (disposed || done || !meta) return;
    done = true;
    onReady(meta);
  };

  const immediate = getClarityRecordingMetaFromCookies();
  if (immediate) {
    queueMicrotask(() => resolveOnce(immediate));
    return () => {};
  }

  getClarityRecordingMetaFromRuntime(resolveOnce);
  if (done) return () => {};

  const started = Date.now();
  const id = window.setInterval(() => {
    if (disposed || done) {
      window.clearInterval(id);
      return;
    }

    const meta = getClarityRecordingMetaFromCookies();
    if (meta) {
      window.clearInterval(id);
      resolveOnce(meta);
      return;
    }
    getClarityRecordingMetaFromRuntime(resolveOnce);
    if (done) {
      window.clearInterval(id);
      return;
    }
    if (Date.now() - started >= timeoutMs) {
      window.clearInterval(id);
    }
  }, intervalMs);

  return () => {
    disposed = true;
    window.clearInterval(id);
  };
}
