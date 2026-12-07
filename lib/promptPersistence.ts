// Utility functions for prompt persistence

export interface PromptData {
  prompt: string;
  createdAt: Date | string;
  status: 'pending' | 'completed' | 'unknown';
  generatedCode?: string;
}

export interface LastPromptResponse {
  success: boolean;
  lastPrompt?: PromptData | null;
  lastOutput?: PromptData | null;
  error?: string;
}

/**
 * Get device type for tracking
 */
export const getDeviceType = (): string => {
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent;
    if (/Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return 'mobile';
    }
  }
  return 'desktop'; // API expects "desktop" | "mobile" | "tablet" | "unknown", not "pc"
};

/**
 * Get user IP address
 */
export const getUserIp = async (): Promise<string | null> => {
  try {
    const res = await fetch('/api/get-ip');
    const contentType = res.headers.get('content-type');
    if (!res.ok || !contentType?.includes('application/json')) {
      return null;
    }
    const text = await res.text();
    const data = JSON.parse(text) as { ip?: string };
    return data.ip ?? null;
  } catch {
    return null;
  }
};

/**
 * Get email by IP address
 */
export const getEmailByIp = async (ip: string): Promise<string | null> => {
  try {
    const res = await fetch('/api/auth/email-by-ip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip }),
    });
    const contentType = res.headers.get('content-type');
    if (!res.ok || !contentType?.includes('application/json')) {
      return null;
    }
    const text = await res.text();
    const data = JSON.parse(text) as { email?: string };
    return data.email ?? null;
  } catch {
    return null;
  }
};

/**
 * Save prompt immediately to database
 */
export const savePromptImmediately = async (
  prompt: string, 
  email?: string | null
): Promise<{ success: boolean; error?: string }> => {
  try {
    if (!prompt.trim()) {
      return { success: false, error: 'Prompt cannot be empty' };
    }

    // Validate prompt length (same as UI limit)
    if (prompt.length > 10000) {
      return { success: false, error: 'Prompt is too long (max 10,000 characters)' };
    }

    const deviceType = getDeviceType();
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
    
    const response = await fetch('/api/prompts/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email || null,
        promptInput: prompt.trim(),
        deviceType
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const result = await response.json().catch(() => ({ error: 'Unknown server error' }));
      return { success: false, error: result.error || `Server error: ${response.status}` };
    }

    const result = await response.json();
    return { success: true };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('Prompt save timeout');
      return { success: false, error: 'Save operation timed out' };
    }
    
    console.error('Error saving prompt:', error);
    
    // Provide user-friendly error messages
    if (error.message?.includes('fetch')) {
      return { success: false, error: 'Network connection error' };
    }
    
    return { success: false, error: 'Failed to save prompt' };
  }
};

/**
 * Retrieve last prompt and output state
 */
export const getLastPromptState = async (
  email?: string | null
): Promise<LastPromptResponse> => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout
    
    const response = await fetch('/api/prompts/last', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email || null
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const result = await response.json().catch(() => ({ error: 'Unknown server error' }));
      return { 
        success: false, 
        error: result.error || `Server error: ${response.status}` 
      };
    }

    const result = await response.json();
    
    return {
      success: true,
      lastPrompt: result.lastPrompt,
      lastOutput: result.lastOutput
    };
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('Prompt retrieval timeout');
      return { 
        success: false, 
        error: 'Request timed out' 
      };
    }
    
    console.error('Error retrieving last prompt:', error);
    
    // Provide user-friendly error messages
    if (error.message?.includes('fetch')) {
      return { 
        success: false, 
        error: 'Network connection error' 
      };
    }
    
    return { 
      success: false, 
      error: 'Failed to retrieve prompt history' 
    };
  }
};

/**
 * Mark a pending prompt as completed with generated code
 */
export const markPromptCompleted = async (
  prompt: string,
  generatedCode: string,
  email?: string | null
): Promise<{ success: boolean; error?: string }> => {
  try {
    // This will be handled by the existing /api/ai/generate endpoint
    // We just need to ensure it moves the prompt from pendingPrompts to promptInputs
    return { success: true };
  } catch (error: any) {
    console.error('Error marking prompt as completed:', error);
    return { success: false, error: error.message || 'Network error' };
  }
};

/**
 * Debounced save function to prevent excessive API calls
 */
let saveTimeout: NodeJS.Timeout | null = null;

export const debouncedSavePrompt = (
  prompt: string, 
  email?: string | null, 
  delay: number = 1000
): Promise<{ success: boolean; error?: string }> => {
  return new Promise((resolve) => {
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }
    
    saveTimeout = setTimeout(async () => {
      const result = await savePromptImmediately(prompt, email);
      resolve(result);
    }, delay);
  });
};
