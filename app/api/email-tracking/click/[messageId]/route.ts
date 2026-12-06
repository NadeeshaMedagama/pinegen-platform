import { NextRequest, NextResponse } from 'next/server';
import EmailTrackingService from '@/lib/emailTrackingService';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  try {
    const resolvedParams = await params;
    const messageId = resolvedParams.messageId;
    const url = request.nextUrl.searchParams.get('url');
    
    if (!messageId || !url) {
      return new NextResponse('Message ID and URL required', { status: 400 });
    }

    // Get user agent and IP address for tracking
    const userAgent = request.headers.get('user-agent') || '';
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ipAddress = forwardedFor?.split(',')[0] || realIp || 'unknown';

    // Record the email click event
    const trackingService = EmailTrackingService.getInstance();
    await trackingService.recordEmailClicked(messageId, url, userAgent, ipAddress);

    // Redirect to the original URL
    return NextResponse.redirect(url);
  } catch (error) {
    console.error('Error recording email click:', error);
    
    // Still redirect even if tracking fails
    const url = request.nextUrl.searchParams.get('url');
    if (url) {
      return NextResponse.redirect(url);
    }
    
    return new NextResponse('Error processing click', { status: 500 });
  }
}
