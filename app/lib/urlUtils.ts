/**
 * Utility functions for safe URL parameter handling
 */

/**
 * Safely decodes a URI component with error handling
 * @param encodedString - The encoded string to decode
 * @returns The decoded string, or the original string if decoding fails
 */
export function safeDecodeURIComponent(encodedString: string): string {
  try {
    return decodeURIComponent(encodedString);
  } catch (error) {
    // Return the original string if decoding fails
    return encodedString;
  }
}

/**
 * Safely encodes a string for use in URL parameters
 * @param string - The string to encode
 * @returns The encoded string, or empty string if encoding fails
 */
export function safeEncodeURIComponent(string: string): string {
  try {
    return encodeURIComponent(string);
  } catch (error) {
    // Return empty string if encoding fails
    return '';
  }
}

/**
 * Safely gets a URL parameter with decoding
 * @param searchParams - URLSearchParams object
 * @param key - The parameter key
 * @returns The decoded parameter value, or null if not found or invalid
 */
export function safeGetURLParam(searchParams: URLSearchParams, key: string): string | null {
  try {
    const value = searchParams.get(key);
    if (!value) return null;
    return safeDecodeURIComponent(value);
  } catch (error) {
    return null;
  }
}

