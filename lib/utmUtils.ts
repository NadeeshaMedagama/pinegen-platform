/**
 * Utility functions for handling UTM parameters
 */

export interface UTMParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

/**
 * Extract UTM parameters from a URL string
 */
export function extractUTMParams(url: string): UTMParams {
  try {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);
    
    return {
      utm_source: params.get('utm_source') || undefined,
      utm_medium: params.get('utm_medium') || undefined,
      utm_campaign: params.get('utm_campaign') || undefined,
      utm_term: params.get('utm_term') || undefined,
      utm_content: params.get('utm_content') || undefined,
    };
  } catch (error) {
    console.error('Error extracting UTM parameters:', error);
    return {};
  }
}

/**
 * Extract UTM parameters from current window location
 */
export function getCurrentUTMParams(url?: string): UTMParams {
  if (typeof window === 'undefined') {
    return {};
  }
  return extractUTMParams(url ?? window.location.href);
}

/**
 * Convert UTM parameters to the format used in our database
 */
export function convertUTMParamsToDBFormat(utmParams: UTMParams): {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
} {
  return {
    utmSource: utmParams.utm_source,
    utmMedium: utmParams.utm_medium,
    utmCampaign: utmParams.utm_campaign,
    utmTerm: utmParams.utm_term,
    utmContent: utmParams.utm_content,
  };
}

/**
 * Check if UTM parameters exist in the current URL
 */
export function hasUTMParams(search?: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const params = new URLSearchParams(search ?? window.location.search);
  return ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].some(
    param => params.has(param)
  );
}

// --- Persistence helpers ---
const UTM_STORAGE_KEY = 'utmParams';

export function saveUTMToStorage(utm: UTMParams): void {
  if (typeof window === 'undefined') return;
  try {
    // Only save if at least one value is present
    const hasAny = Object.values(utm).some(Boolean);
    if (!hasAny) return;
    const payload = { ...utm, savedAt: Date.now() } as Record<string, unknown>;
    localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

export function getUTMFromStorage(): UTMParams {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      utm_source: (parsed['utm_source'] as string) || undefined,
      utm_medium: (parsed['utm_medium'] as string) || undefined,
      utm_campaign: (parsed['utm_campaign'] as string) || undefined,
      utm_term: (parsed['utm_term'] as string) || undefined,
      utm_content: (parsed['utm_content'] as string) || undefined,
    };
  } catch {
    return {};
  }
}

export function clearUTMFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(UTM_STORAGE_KEY);
  } catch {}
}
