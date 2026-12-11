/**
 * Clipboard utility functions for copying text to clipboard
 */

export interface ClipboardResult {
    success: boolean;
    error?: string;
}

/**
 * Copy text to clipboard with fallback for older browsers
 */
export async function copyToClipboard(text: string): Promise<ClipboardResult> {
    try {
        // Check if clipboard API is available
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return { success: true };
        } else {
            // Fallback for older browsers or non-secure contexts
            return await fallbackCopyToClipboard(text);
        }
    } catch (error) {
        console.error('Clipboard copy failed:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to copy to clipboard'
        };
    }
}

/**
 * Fallback method for copying to clipboard
 */
async function fallbackCopyToClipboard(text: string): Promise<ClipboardResult> {
    try {
        // Create a temporary textarea element
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);

        // Select and copy the text
        textArea.focus();
        textArea.select();
        const successful = document.execCommand('copy');

        // Clean up
        document.body.removeChild(textArea);

        if (successful) {
            return { success: true };
        } else {
            return {
                success: false,
                error: 'Copy command failed'
            };
        }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Fallback copy failed'
        };
    }
}

/**
 * Check if clipboard API is supported
 */
export function isClipboardSupported(): boolean {
    return !!(navigator.clipboard && window.isSecureContext);
}

/**
 * Check if clipboard write is supported
 */
export function isClipboardWriteSupported(): boolean {
    return !!(navigator.clipboard && navigator.clipboard.writeText);
}
