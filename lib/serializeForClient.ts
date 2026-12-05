/**
 * Serializes data to ensure it can be passed to Client Components in Next.js.
 * Converts Date objects, class instances, and other non-serializable data to plain objects/strings.
 * This prevents "Only plain objects can be passed to Client Components" errors.
 * 
 * @param data - The data to serialize
 * @param visited - Internal parameter to track circular references
 * @returns Serialized plain object/array/primitive safe for Client Components
 * 
 * @example
 * ```tsx
 * // In a Server Component
 * const post = await fetchPost();
 * const serializedPost = serializeForClient(post);
 * return <ClientComponent data={serializedPost} />;
 * ```
 */
export function serializeForClient(data: any, visited = new WeakSet()): any {
  if (data === null || data === undefined) {
    return data;
  }

  // Handle Date objects
  if (data instanceof Date) {
    return data.toISOString();
  }

  // Handle primitives (string, number, boolean, bigint, symbol)
  if (typeof data !== 'object') {
    // Convert bigint to string (bigint is not JSON serializable)
    if (typeof data === 'bigint') {
      return String(data);
    }
    // Symbols cannot be serialized, skip them
    if (typeof data === 'symbol') {
      return undefined;
    }
    return data;
  }

  // Check for circular references
  if (visited.has(data)) {
    console.warn('[Serialization] Circular reference detected, returning null');
    return null;
  }

  // Handle arrays - serialize each item
  if (Array.isArray(data)) {
    visited.add(data);
    const result = data.map(item => serializeForClient(item, visited));
    visited.delete(data);
    return result;
  }

  // For ALL object types, use JSON.stringify/parse as the primary method
  // This is the most reliable way to ensure only serializable data passes through
  // It handles:
  // - Objects with null prototypes
  // - Class instances
  // - Circular references (with proper handling)
  // - Non-enumerable properties (they're skipped, which is what we want)
  
  visited.add(data);
  
  try {
    // Use JSON.stringify with a custom replacer to handle special types
    // JSON.stringify will throw if there are circular references, which we'll catch
    const jsonString = JSON.stringify(data, (key, value) => {
      // Custom replacer to handle special cases
      if (value instanceof Date) {
        return value.toISOString();
      }
      if (typeof value === 'bigint') {
        return String(value);
      }
      if (typeof value === 'symbol') {
        return undefined; // Symbols are skipped
      }
      if (typeof value === 'function') {
        return undefined; // Functions are skipped
      }
      // Handle undefined - JSON.stringify removes undefined from objects and arrays
      // We don't need to do anything special here
      
      return value;
    });
    
    visited.delete(data);
    
    // Parse the JSON string - this already gives us a plain object/array/primitive
    // JSON.parse returns only plain objects, arrays, and primitives - exactly what we need
    return JSON.parse(jsonString);
  } catch (e) {
    visited.delete(data);
    
    // If JSON serialization fails, try manual conversion as fallback
    console.warn('[Serialization] JSON serialization failed, trying manual conversion', e);
    
    try {
      const plain: any = Array.isArray(data) ? [] : {};
      const keys = Array.isArray(data) 
        ? data.map((_, i) => i)
        : Object.keys(data);
      
      for (const key of keys) {
        try {
          const value = serializeForClient(data[key], visited);
          if (value !== undefined) {
            if (Array.isArray(plain)) {
              plain.push(value);
            } else {
              plain[key] = value;
            }
          }
        } catch (err) {
          // Skip this property
          console.warn(`[Serialization] Skipping property: ${String(key)}`, err);
        }
      }
      
      return plain;
    } catch (manualError) {
      console.error('[Serialization] All serialization methods failed, returning null', manualError);
      return null;
    }
  }
}
