/**
 * HTTP Request Logger
 * Logs all HTTP requests (fetch, axios) in backend-style format
 */

import { serverLogger } from './serverLogger';

/**
 * Log HTTP request in backend format
 * Format: YYYY-MM-DD HH:MM:SS - httpx - INFO - HTTP Request: METHOD URL "HTTP/1.1 STATUS"
 */
export async function logHttpRequest(
  method: string,
  url: string,
  status: number,
  statusText?: string,
  duration?: number
): Promise<void> {
  try {
    const statusLine = statusText 
      ? `"HTTP/1.1 ${status} ${statusText}"`
      : `"HTTP/1.1 ${status} ${getStatusText(status)}"`;
    
    const message = `HTTP Request: ${method} ${url} ${statusLine}`;
    
    // Winston will automatically format and color this in terminal
    await serverLogger.info(message, {
      module: 'httpx',
      method,
      url,
      status,
      statusText: statusText || getStatusText(status),
      duration,
    });
  } catch (error) {
    // Silently fail - don't break the application if logging fails
    console.error('[HTTP Logger] Failed to log request:', error);
  }
}

/**
 * Get status text from status code
 */
function getStatusText(status: number): string {
  const statusTexts: { [key: number]: string } = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    500: 'Internal Server Error',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
  };
  return statusTexts[status] || 'Unknown';
}

/**
 * Wrapper for fetch that automatically logs requests
 */
export async function loggedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const startTime = Date.now();
  const method = init?.method || 'GET';
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

  try {
    const response = await fetch(input, init);
    const duration = Date.now() - startTime;
    
    await logHttpRequest(method, url, response.status, response.statusText, duration);
    
    return response;
  } catch (error) {
    const duration = Date.now() - startTime;
    
    // Log failed requests
    await serverLogger.error(
      `HTTP Request failed: ${method} ${url}`,
      error instanceof Error ? error : new Error(String(error)),
      {
        module: 'httpx',
        method,
        url,
        duration,
      }
    );
    
    throw error;
  }
}

