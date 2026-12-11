import { NextRequest } from 'next/server';

/**
 * Get the appropriate cookie domain based on the request host
 * @param request - The NextRequest object
 * @returns The cookie domain string or undefined for localhost
 */
export function getCookieDomain(request: NextRequest): string | undefined {
  const host = request.headers.get('host') || '';
  
  // Return undefined if host is missing
  if (!host) {
    return undefined;
  }
  
  const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1');
  const isProduction = process.env.NODE_ENV === 'production';
  
  // For localhost or non-production, don't set domain
  if (!isProduction || isLocalhost) {
    return undefined;
  }
  
  // For production, use the actual host domain
  // Remove port if present and get the domain
  const domain = host.split(':')[0];
  
  // Handle multi-part TLDs (e.g., .co.uk, .com.au)
  // Common two-part TLDs
  const twoPartTlds = ['co.uk', 'com.au', 'co.nz', 'co.za', 'com.br', 'co.jp'];
  const domainParts = domain.split('.');
  
  // Check if it's a two-part TLD
  if (domainParts.length >= 3) {
    const lastTwo = domainParts.slice(-2).join('.');
    if (twoPartTlds.includes(lastTwo)) {
      // For two-part TLDs, take last 3 parts (e.g., example.co.uk -> .example.co.uk)
      return `.${domainParts.slice(-3).join('.')}`;
    }
  }
  
  // If it's a subdomain, use the parent domain
  if (domainParts.length > 2) {
    return `.${domainParts.slice(-2).join('.')}`;
  } else {
    return `.${domain}`;
  }
}

/**
 * Check if the current environment is production
 * @returns boolean indicating if we're in production
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
