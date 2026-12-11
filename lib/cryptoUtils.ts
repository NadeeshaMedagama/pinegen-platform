/**
 * Secure random generation utilities using Web Crypto API
 * Replaces Node.js crypto module for better compatibility
 */

/**
 * Gets the crypto object (Web Crypto API) - works in both browser and Node.js
 */
function getCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }
  if (typeof window !== 'undefined' && window.crypto) {
    return window.crypto;
  }
  throw new Error('Crypto API not available');
}

/**
 * Generates cryptographically secure random bytes
 * @param length - Number of bytes to generate
 * @returns Buffer containing random bytes
 */
export function randomBytes(length: number): Buffer {
  const array = new Uint8Array(length);
  getCrypto().getRandomValues(array);
  return Buffer.from(array);
}

/**
 * Generates a cryptographically secure random hex string
 * @param byteLength - Number of bytes to generate (default: 32)
 * @returns Hex string
 */
export function randomHex(byteLength: number = 32): string {
  return randomBytes(byteLength).toString('hex');
}

/**
 * Generates a random integer between min (inclusive) and max (exclusive)
 * @param min - Minimum value (inclusive)
 * @param max - Maximum value (exclusive)
 * @returns Random integer
 */
export function randomInt(min: number, max: number): number {
  if (min >= max) {
    throw new Error('min must be less than max');
  }
  
  const range = max - min;
  
  // Maximum value we can generate (2^32 - 1 = 4294967295)
  const MAX_SAFE_UINT32 = 0xFFFFFFFF;
  
  // Calculate the largest multiple of range that fits in our random space
  // This ensures uniform distribution through rejection sampling
  const maxValid = Math.floor(MAX_SAFE_UINT32 / range) * range;
  
  let randomValue: number;
  
  do {
    // Generate 4 random bytes (32 bits)
    const randomBytes = new Uint8Array(4);
    getCrypto().getRandomValues(randomBytes);
    
    // Combine bytes into a 32-bit unsigned integer
    // Use bitwise OR and shifts, then mask to ensure unsigned
    randomValue = (randomBytes[0] | 
                   (randomBytes[1] << 8) | 
                   (randomBytes[2] << 16) | 
                   (randomBytes[3] << 24)) >>> 0; // >>> 0 converts to unsigned 32-bit
    
  } while (randomValue >= maxValid);
  
  return min + (randomValue % range);
}

/**
 * Generates a random UUID v4
 * @returns UUID string
 */
export function randomUUID(): string {
  const crypto = getCrypto();
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older environments
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant bits
  
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32)
  ].join('-');
}

