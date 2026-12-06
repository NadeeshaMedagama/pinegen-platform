import { NextRequest, NextResponse } from 'next/server';
import EmailTrackingService from '@/lib/emailTrackingService';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  try {
    const resolvedParams = await params;
    const messageId = resolvedParams.messageId;
    
    if (!messageId) {
      return new NextResponse('Message ID required', { status: 400 });
    }

    // Get user agent and IP address for tracking
    const userAgent = request.headers.get('user-agent') || '';
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ipAddress = forwardedFor?.split(',')[0] || realIp || 'unknown';

    // Record the email unsubscribe event
    const trackingService = EmailTrackingService.getInstance();
    await trackingService.recordEmailUnsubscribed(messageId, userAgent, ipAddress);

    // Return a simple unsubscribe confirmation page
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Unsubscribed - PineGen AI</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 400px;
            width: 90%;
          }
          .logo {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            margin: 0 auto 20px;
          }
          h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 24px;
          }
          p {
            color: #666;
            line-height: 1.6;
            margin-bottom: 20px;
          }
          .btn {
            background: #667eea;
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            display: inline-block;
            transition: background 0.3s;
          }
          .btn:hover {
            background: #5a6fd8;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <img src="https://res.cloudinary.com/dymz9yfzv/image/upload/v1746790043/newsletterLogo_cgl8aa.png" alt="PineGen AI" class="logo">
          <h1>Successfully Unsubscribed</h1>
          <p>You have been successfully unsubscribed from our email list. We're sorry to see you go!</p>
          <p>If you change your mind, you can always resubscribe by visiting our website.</p>
          <a href="https://pinegen.ai" class="btn">Visit PineGen AI</a>
        </div>
      </body>
      </html>
    `;

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  } catch (error) {
    console.error('Error recording email unsubscribe:', error);
    
    // Still return the unsubscribe page even if tracking fails
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Unsubscribed - PineGen AI</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 12px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 400px;
            width: 90%;
          }
          .logo {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            margin: 0 auto 20px;
          }
          h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 24px;
          }
          p {
            color: #666;
            line-height: 1.6;
            margin-bottom: 20px;
          }
          .btn {
            background: #667eea;
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            display: inline-block;
            transition: background 0.3s;
          }
          .btn:hover {
            background: #5a6fd8;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <img src="https://res.cloudinary.com/dymz9yfzv/image/upload/v1746790043/newsletterLogo_cgl8aa.png" alt="PineGen AI" class="logo">
          <h1>Successfully Unsubscribed</h1>
          <p>You have been successfully unsubscribed from our email list. We're sorry to see you go!</p>
          <p>If you change your mind, you can always resubscribe by visiting our website.</p>
          <a href="https://pinegen.ai" class="btn">Visit PineGen AI</a>
        </div>
      </body>
      </html>
    `;

    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }
}
