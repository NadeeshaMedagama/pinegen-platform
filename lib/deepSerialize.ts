/**
 * Deeply serializes data to ensure 100% plain objects with Object.prototype
 * This is a more aggressive version that handles all edge cases
 */

export function deepSerialize(data: any, depth = 0, maxDepth = 50): any {
  // Prevent infinite recursion
  if (depth > maxDepth) {
    console.warn('[deepSerialize] Max depth reached, returning null');
    return null;
  }

  // Handle null/undefined
  if (data === null || data === undefined) {
    return data;
  }

  // Handle primitives
  if (typeof data !== 'object') {
    if (typeof data === 'bigint') {
      return String(data);
    }
    if (typeof data === 'symbol' || typeof data === 'function') {
      return undefined;
    }
    return data;
  }

  // Handle Date objects
  if (data instanceof Date) {
    return data.toISOString();
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(item => deepSerialize(item, depth + 1, maxDepth));
  }

  // For all objects, use JSON.stringify/parse to ensure plain object
  try {
    // First, try to serialize via JSON
    const jsonString = JSON.stringify(data, (key, value) => {
      // Handle special types in the replacer
      if (value instanceof Date) {
        return value.toISOString();
      }
      if (typeof value === 'bigint') {
        return String(value);
      }
      if (typeof value === 'symbol' || typeof value === 'function') {
        return undefined;
      }
      // Check for null prototypes
      if (typeof value === 'object' && value !== null) {
        const proto = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null && proto !== Array.prototype) {
          // Object has non-standard prototype, convert to plain object
          const plain: any = {};
          for (const k in value) {
            if (Object.prototype.hasOwnProperty.call(value, k)) {
              plain[k] = value[k];
            }
          }
          return plain;
        }
      }
      return value;
    });

    const parsed = JSON.parse(jsonString);

    // Recursively process nested objects to ensure they're all plain
    if (typeof parsed === 'object' && parsed !== null) {
      if (Array.isArray(parsed)) {
        return parsed.map(item => deepSerialize(item, depth + 1, maxDepth));
      } else {
        const result: any = {};
        for (const key in parsed) {
          if (Object.prototype.hasOwnProperty.call(parsed, key)) {
            result[key] = deepSerialize(parsed[key], depth + 1, maxDepth);
          }
        }
        // Verify prototype
        if (Object.getPrototypeOf(result) !== Object.prototype) {
          // Force plain object
          return JSON.parse(JSON.stringify(result));
        }
        return result;
      }
    }

    return parsed;
  } catch (error) {
    console.error('[deepSerialize] JSON serialization failed:', error);
    // Fallback: manually create plain object
    try {
      const plain: any = Array.isArray(data) ? [] : {};
      const keys = Array.isArray(data) 
        ? data.map((_, i) => i)
        : Object.keys(data);
      
      for (const key of keys) {
        try {
          const value = deepSerialize(data[key], depth + 1, maxDepth);
          if (value !== undefined) {
            if (Array.isArray(plain)) {
              plain.push(value);
            } else {
              plain[key] = value;
            }
          }
        } catch (err) {
          console.warn(`[deepSerialize] Skipping property ${String(key)}:`, err);
        }
      }
      
      // Ensure plain object prototype
      if (!Array.isArray(plain) && Object.getPrototypeOf(plain) !== Object.prototype) {
        return JSON.parse(JSON.stringify(plain));
      }
      
      return plain;
    } catch (fallbackError) {
      console.error('[deepSerialize] All methods failed:', fallbackError);
      return null;
    }
  }
}

/**
 * Validates that an object is safe to pass to Client Components
 */
export function validateSerializable(data: any, path = 'root'): { valid: boolean; error?: string } {
  if (data === null || data === undefined) {
    return { valid: true };
  }

  if (typeof data !== 'object') {
    return { valid: true };
  }

  // Check prototype
  const proto = Object.getPrototypeOf(data);
  if (proto !== Object.prototype && proto !== Array.prototype && proto !== null) {
    return { 
      valid: false, 
      error: `Object at ${path} has non-standard prototype: ${proto.constructor?.name || 'unknown'}` 
    };
  }

  // Check for Date objects
  if (data instanceof Date) {
    return { 
      valid: false, 
      error: `Date object found at ${path}` 
    };
  }

  // Recursively check nested objects
  if (Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) {
      const result = validateSerializable(data[i], `${path}[${i}]`);
      if (!result.valid) {
        return result;
      }
    }
  } else {
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const result = validateSerializable(data[key], `${path}.${key}`);
        if (!result.valid) {
          return result;
        }
      }
    }
  }

  return { valid: true };
}
