/**
 * Email Canonicalization Utility
 * 
 * Normalizes email addresses to their canonical forms, handling
 * provider-specific aliases like Gmail dot variations and plus addressing.
 */

export interface CanonicalEmailResult {
  canonicalEmail: string;
  originalEmail: string;
  isGmail: boolean;
  plusPrefix: string | null;
}

export function getCanonicalEmail(email: string): CanonicalEmailResult {
  const originalEmail = email.trim();
  const lowercased = originalEmail.toLowerCase();
  
  if (!lowercased.includes('@')) {
    return {
      canonicalEmail: lowercased,
      originalEmail,
      isGmail: false,
      plusPrefix: null
    };
  }

  const [localPart, domain] = lowercased.split('@');
  
  // Gmail specific canonicalization
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    // 1. Extract plus prefix if it exists
    let cleanLocalPart = localPart;
    let plusPrefix: string | null = null;
    
    if (localPart.includes('+')) {
      const parts = localPart.split('+');
      cleanLocalPart = parts[0];
      plusPrefix = parts.slice(1).join('+') || null;
    }
    
    // 2. Remove dots
    cleanLocalPart = cleanLocalPart.replace(/\./g, '');
    
    return {
      canonicalEmail: `${cleanLocalPart}@gmail.com`, // Normalize domain to gmail.com too
      originalEmail,
      isGmail: true,
      plusPrefix
    };
  }
  
  // For other providers, just lowercase it as canonical
  // We can add Yahoo, Outlook etc. rules later if needed
  return {
    canonicalEmail: lowercased,
    originalEmail,
    isGmail: false,
    plusPrefix: null
  };
}
