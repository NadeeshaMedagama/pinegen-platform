import { NextRequest, NextResponse } from 'next/server';
import { parse } from 'cookie';

export async function GET(request: NextRequest) {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = parse(cookieHeader);
    const host = request.headers.get('host');
    const protocol = request.headers.get('x-forwarded-proto') || 'http';
    const userAgent = request.headers.get('user-agent');

    const debugInfo = {
      timestamp: new Date().toISOString(),
      request: {
        host,
        protocol,
        userAgent: userAgent?.substring(0, 100) + '...' // Truncate for readability
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        cookieDomain: process.env.COOKIE_DOMAIN || 'not set'
      },
      cookies: {
        authToken: cookies.auth_token ? 'present' : 'missing',
        authTokenLength: cookies.auth_token ? cookies.auth_token.length : 0,
        allCookieNames: Object.keys(cookies),
        rawCookieHeader: cookieHeader ? 'present' : 'missing'
      }
    };

    return NextResponse.json({
      status: 'debug info retrieved',
      data: debugInfo
    });

  } catch (error: any) {
    return NextResponse.json({
      error: 'Debug endpoint failed',
      message: error.message
    }, { status: 500 });
  }
}
