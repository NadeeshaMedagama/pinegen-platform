import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import EmailTracking from '@/backend/models/emailTrackingModel';

// Connect to MongoDB
const connectDB = async () => {
  if (mongoose.connections[0].readyState) return;
  
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
  } catch (error) {
    console.error('[SERVER] [ZOHO WEBHOOK] MongoDB connection error:', error);
    throw new Error('Database connection failed');
  }
};

export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectDB();
    
    const body = await request.json();
    
    // Validate webhook payload
    if (!body || !body.messageId) {
      console.error('[SERVER] [ZOHO WEBHOOK] Invalid webhook payload');
      return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
    }
    
    const {
      messageId,
      recipientEmail,
      senderEmail,
      subject,
      eventType,
      eventTime,
      campaignId,
      templateId,
      metadata
    } = body;
    
    // Map Zoho event types to our status types
    let status: string;
    let statusDetails: any = {};
    
    switch (eventType) {
      case 'delivered':
        status = 'delivered';
        break;
      case 'opened':
        status = 'opened';
        statusDetails = {
          location: body.location,
          userAgent: body.userAgent,
          ipAddress: body.ipAddress
        };
        break;
      case 'clicked':
        status = 'clicked';
        statusDetails = {
          location: body.location,
          userAgent: body.userAgent,
          ipAddress: body.ipAddress,
          clickedUrl: body.clickedUrl
        };
        break;
      case 'bounced':
        status = 'bounced';
        statusDetails = {
          reason: body.bounceReason,
          bounceType: body.bounceType
        };
        break;
      case 'unsubscribed':
        status = 'unsubscribed';
        statusDetails = {
          reason: body.unsubscribeReason
        };
        break;
      case 'spam':
        status = 'spam';
        statusDetails = {
          spamScore: body.spamScore,
          reason: body.spamReason
        };
        break;
      case 'failed':
        status = 'failed';
        statusDetails = {
          reason: body.failureReason
        };
        break;
      default:
        console.error(`[SERVER] [ZOHO WEBHOOK] Unknown event type: ${eventType}`);
        return NextResponse.json({ error: 'Unknown event type' }, { status: 400 });
    }
    
    // Find existing email tracking record
    // Test database connection by counting records
    try {
      await (EmailTracking as any).countDocuments();
    } catch (countError) {
      console.error(`[SERVER] [ZOHO WEBHOOK] Error counting records:`, countError);
    }
    
    let emailTracking = await (EmailTracking as any).findOne({ messageId });
    
    if (emailTracking) {
      // Update existing record
      await emailTracking.updateStatus(status, statusDetails);
    } else {
      // Create new record if it doesn't exist
      const newTrackingRecord = {
        messageId,
        recipientEmail: recipientEmail || 'unknown@example.com',
        senderEmail: senderEmail || 'info@pinegen.ai',
        subject: subject || 'Email from webhook',
        status,
        statusDetails,
        sentAt: eventTime ? new Date(eventTime) : new Date(),
        campaignId,
        templateId,
        metadata
      };
      
      await (EmailTracking as any).create(newTrackingRecord);
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `Email status updated to ${status}`,
      debug: 'POST method processed successfully'
    });
    
  } catch (error) {
    console.error('[SERVER] [ZOHO WEBHOOK] Error processing webhook:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ 
    message: 'Zoho Email Tracking Webhook Endpoint',
    status: 'active'
  });
}
