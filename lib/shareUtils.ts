/**
 * Social sharing utility functions
 */

export interface ShareOptions {
    url: string;
    title: string;
    text: string;
    utm?: {
        source: string;
        medium: string;
        campaign: string;
    };
}

export interface ShareResult {
    success: boolean;
    error?: string;
}

/**
 * Share to social media platforms
 */
export function shareToSocial(platform: string, options: ShareOptions): ShareResult {
    try {
        const { url, title, text, utm } = options;

        // Add UTM parameters if provided
        const shareUrl = utm ? addUtmParameters(url, utm) : url;

        switch (platform.toLowerCase()) {
            case 'email':
                return shareToEmail(shareUrl, title, text);
            case 'facebook':
                return shareToFacebook(shareUrl, title);
            case 'whatsapp':
                return shareToWhatsApp(shareUrl, title, text);
            case 'telegram':
                return shareToTelegram(shareUrl, title, text);
            case 'web':
                return shareViaWebAPI(shareUrl, title, text);
            default:
                return {
                    success: false,
                    error: `Unsupported platform: ${platform}`
                };
        }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Share failed'
        };
    }
}

/**
 * Share via Email
 */
function shareToEmail(url: string, title: string, text: string): ShareResult {
    const subject = encodeURIComponent(title);
    const body = encodeURIComponent(`${text}\n\n${url}`);
    const shareUrl = `mailto:?subject=${subject}&body=${body}`;
    window.open(shareUrl, '_blank');
    return { success: true };
}

/**
 * Share to Facebook
 */
function shareToFacebook(url: string, title: string): ShareResult {
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(title)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
    return { success: true };
}

/**
 * Share to Twitter/X
 */
function shareToTwitter(url: string, title: string, text: string): ShareResult {
    const shareText = `${title} ${text}`;
    const shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
    return { success: true };
}

/**
 * Share to LinkedIn
 */
function shareToLinkedIn(url: string, title: string, text: string): ShareResult {
    const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&summary=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
    return { success: true };
}

/**
 * Share to WhatsApp
 */
function shareToWhatsApp(url: string, title: string, text: string): ShareResult {
    const shareText = `${title}\n\n${text}\n\n${url}`;
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
    return { success: true };
}

/**
 * Share to Telegram
 */
function shareToTelegram(url: string, title: string, text: string): ShareResult {
    const shareText = `${title}\n\n${text}`;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`;
    window.open(shareUrl, '_blank', 'width=600,height=400');
    return { success: true };
}

/**
 * Share via Web Share API (mobile devices)
 */
function shareViaWebAPI(url: string, title: string, text: string): ShareResult {
    if (navigator.share) {
        navigator.share({
            title,
            text,
            url
        }).then(() => {
            return { success: true };
        }).catch((error) => {
            return {
                success: false,
                error: error.message
            };
        });
    } else {
        return {
            success: false,
            error: 'Web Share API not supported'
        };
    }

    return { success: true };
}

/**
 * Add UTM parameters to URL
 */
function addUtmParameters(url: string, utm: { source: string; medium: string; campaign: string }): string {
    try {
        const urlObj = new URL(url);
        urlObj.searchParams.set('utm_source', utm.source);
        urlObj.searchParams.set('utm_medium', utm.medium);
        urlObj.searchParams.set('utm_campaign', utm.campaign);
        return urlObj.toString();
    } catch (error) {
        // If URL parsing fails, append parameters manually
        const separator = url.includes('?') ? '&' : '?';
        return `${url}${separator}utm_source=${encodeURIComponent(utm.source)}&utm_medium=${encodeURIComponent(utm.medium)}&utm_campaign=${encodeURIComponent(utm.campaign)}`;
    }
}

/**
 * Check if Web Share API is supported
 */
export function isWebShareSupported(): boolean {
    return !!(navigator.share && navigator.canShare);
}

/**
 * Get the best sharing method for the current platform
 */
export function getBestShareMethod(): 'web' | 'social' {
    if (isWebShareSupported()) {
        return 'web';
    }
    return 'social';
}

/**
 * Share with automatic platform detection
 */
export function smartShare(options: ShareOptions): ShareResult {
    const method = getBestShareMethod();

    if (method === 'web') {
        return shareViaWebAPI(options.url, options.title, options.text);
    } else {
        // Default to Twitter for social sharing
        return shareToTwitter(options.url, options.title, options.text);
    }
}
