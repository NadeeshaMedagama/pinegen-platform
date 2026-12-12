import { ROUTES } from "./routes";
/**
 * Determine the correct cookie domain for production
 */

export function getCookieDomain(request: Request): string | undefined {
  if (process.env.NODE_ENV !== 'production') {
    return undefined;
  }
  
  try {
    // Get the hostname from the request
    const hostname = request.headers.get('host') || '';
    if (hostname.includes('www.pinegen.ai') || hostname.includes('pinegen.ai')) {
      return '.pinegen.ai'; // This will work for both www.pinegen.ai and pinegen.ai
    }
    if (hostname.includes('qa.pingen.ai') || hostname.includes('pingen.ai')) {
      return '.pingen.ai'; // Allow qa.pingen.ai and pingen.ai for token verification
    }

    // If hostname doesn't match expected domains, don't set domain (will use current domain)
    return undefined;
  } catch (error) {
    console.error('Error determining cookie domain:', error);
    return undefined;
  }
}

/**
 * Clear authentication state and redirect to login
 */
export function clearAuthAndRedirect(router: any) {
  if (typeof window !== 'undefined') {
    // Clear any stored auth data
    localStorage.removeItem('chatUserId');
    sessionStorage.clear();
    
    // Clear cookies by setting them to expire
    document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    
    // Redirect to login
    router.push(ROUTES.LOGIN);
  }
}

