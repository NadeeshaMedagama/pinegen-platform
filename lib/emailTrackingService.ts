import { connectToDatabase } from './mongodb';
import { ObjectId } from 'mongodb';
import { randomHex } from './cryptoUtils';
import getConfig from '@/app/utils/config';

export interface EmailEvent {
  _id?: any;
  messageId: string;
  recipientEmail: string;
  templateId?: string;
  templateName?: string;
  subject: string;
  eventType: 'sent' | 'delivered' | 'opened' | 'clicked' | 'bounced' | 'unsubscribed' | 'spam';
  eventData?: {
    userAgent?: string;
    ipAddress?: string;
    clickedUrl?: string;
    bounceReason?: string;
    bounceType?: 'hard' | 'soft';
  };
  timestamp: Date;
  campaignId?: string;
  userId?: string;
}

export interface EmailCampaign {
  _id?: any;
  name: string;
  templateId: string;
  templateName: string;
  subject: string;
  recipientCount: number;
  sentCount: number;
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  bouncedCount: number;
  unsubscribedCount: number;
  spamCount: number;
  createdAt: Date;
  updatedAt: Date;
  status: 'draft' | 'sending' | 'sent' | 'completed';
}

export interface EmailTemplate {
  _id?: any;
  name: string;
  subject: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

class EmailTrackingService {
  private static instance: EmailTrackingService;

  public static getInstance(): EmailTrackingService {
    if (!EmailTrackingService.instance) {
      EmailTrackingService.instance = new EmailTrackingService();
    }
    return EmailTrackingService.instance;
  }

  /**
   * Generate a unique message ID for tracking
   */
  private generateMessageId(): string {
    return randomHex(16);
  }

  /**
   * Add tracking pixel to HTML email
   */
  public addTrackingPixel(htmlContent: string, messageId: string): string {
    const appUrl = getConfig().APP_URL || 'https://pinegen.ai';
    const trackingPixel = `
      <img src="${appUrl}/api/email-tracking/pixel/${messageId}" 
           width="1" height="1" style="display:none;" alt="" />
    `;
    
    // Insert tracking pixel before closing body tag
    if (htmlContent.includes('</body>')) {
      return htmlContent.replace('</body>', `${trackingPixel}\n</body>`);
    } else {
      return htmlContent + trackingPixel;
    }
  }

  /**
   * Add click tracking to links in HTML email
   */
  public addClickTracking(htmlContent: string, messageId: string): string {
    // Replace all href attributes with tracking URLs
    return htmlContent.replace(
      /href=["']([^"']+)["']/gi,
      (match, url) => {
        // Skip tracking pixel and unsubscribe links
        if (url.includes('/api/email-tracking/pixel/') || url.includes('unsubscribe')) {
          return match;
        }
        
        const encodedUrl = encodeURIComponent(url);
        const appUrl = getConfig().APP_URL || 'https://pinegen.ai';
        const trackingUrl = `${appUrl}/api/email-tracking/click/${messageId}?url=${encodedUrl}`;
        return `href="${trackingUrl}"`;
      }
    );
  }

  /**
   * Record email sent event
   */
  public async recordEmailSent(
    messageId: string,
    recipientEmail: string,
    subject: string,
    templateId?: string,
    templateName?: string,
    campaignId?: string,
    userId?: string
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    const event: EmailEvent = {
      messageId,
      recipientEmail,
      templateId,
      templateName,
      subject,
      eventType: 'sent',
      timestamp: new Date(),
      campaignId,
      userId
    };

    await db.collection('emailEvents').insertOne(event);
    
    // Update campaign stats if campaignId exists
    if (campaignId) {
      await db.collection('emailCampaigns').updateOne(
        { _id: new ObjectId(campaignId) },
        { 
          $inc: { sentCount: 1 },
          $set: { updatedAt: new Date() }
        }
      );
    }
  }

  /**
   * Record email opened event
   */
  public async recordEmailOpened(
    messageId: string,
    userAgent?: string,
    ipAddress?: string
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    const event: EmailEvent = {
      messageId,
      recipientEmail: '', // Will be filled from existing record
      subject: '', // Will be filled from existing record
      eventType: 'opened',
      eventData: {
        userAgent,
        ipAddress
      },
      timestamp: new Date()
    };

    // Get the original email record to fill in missing data
    const originalEmail = await db.collection('emailEvents').findOne({
      messageId,
      eventType: 'sent'
    });

    if (originalEmail) {
      event.recipientEmail = originalEmail.recipientEmail;
      event.subject = originalEmail.subject;
      event.templateId = originalEmail.templateId;
      event.templateName = originalEmail.templateName;
      event.campaignId = originalEmail.campaignId;
      event.userId = originalEmail.userId;

      await db.collection('emailEvents').insertOne(event);

      // Update campaign stats
      if (originalEmail.campaignId) {
        await db.collection('emailCampaigns').updateOne(
          { _id: new ObjectId(originalEmail.campaignId) },
          { 
            $inc: { openedCount: 1 },
            $set: { updatedAt: new Date() }
          }
        );
      }
    }
  }

  /**
   * Record email clicked event
   */
  public async recordEmailClicked(
    messageId: string,
    clickedUrl: string,
    userAgent?: string,
    ipAddress?: string
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    const event: EmailEvent = {
      messageId,
      recipientEmail: '', // Will be filled from existing record
      subject: '', // Will be filled from existing record
      eventType: 'clicked',
      eventData: {
        clickedUrl,
        userAgent,
        ipAddress
      },
      timestamp: new Date()
    };

    // Get the original email record
    const originalEmail = await db.collection('emailEvents').findOne({
      messageId,
      eventType: 'sent'
    });

    if (originalEmail) {
      event.recipientEmail = originalEmail.recipientEmail;
      event.subject = originalEmail.subject;
      event.templateId = originalEmail.templateId;
      event.templateName = originalEmail.templateName;
      event.campaignId = originalEmail.campaignId;
      event.userId = originalEmail.userId;

      await db.collection('emailEvents').insertOne(event);

      // Update campaign stats
      if (originalEmail.campaignId) {
        await db.collection('emailCampaigns').updateOne(
          { _id: new ObjectId(originalEmail.campaignId) },
          { 
            $inc: { clickedCount: 1 },
            $set: { updatedAt: new Date() }
          }
        );
      }
    }
  }

  /**
   * Record email bounced event
   */
  public async recordEmailBounced(
    messageId: string,
    bounceReason: string,
    bounceType: 'hard' | 'soft' = 'soft'
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    const event: EmailEvent = {
      messageId,
      recipientEmail: '', // Will be filled from existing record
      subject: '', // Will be filled from existing record
      eventType: 'bounced',
      eventData: {
        bounceReason,
        bounceType
      },
      timestamp: new Date()
    };

    // Get the original email record
    const originalEmail = await db.collection('emailEvents').findOne({
      messageId,
      eventType: 'sent'
    });

    if (originalEmail) {
      event.recipientEmail = originalEmail.recipientEmail;
      event.subject = originalEmail.subject;
      event.templateId = originalEmail.templateId;
      event.templateName = originalEmail.templateName;
      event.campaignId = originalEmail.campaignId;
      event.userId = originalEmail.userId;

      await db.collection('emailEvents').insertOne(event);

      // Update campaign stats
      if (originalEmail.campaignId) {
        await db.collection('emailCampaigns').updateOne(
          { _id: new ObjectId(originalEmail.campaignId) },
          { 
            $inc: { bouncedCount: 1 },
            $set: { updatedAt: new Date() }
          }
        );
      }
    }
  }

  /**
   * Record email unsubscribed event
   */
  public async recordEmailUnsubscribed(
    messageId: string,
    userAgent?: string,
    ipAddress?: string
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    const event: EmailEvent = {
      messageId,
      recipientEmail: '', // Will be filled from existing record
      subject: '', // Will be filled from existing record
      eventType: 'unsubscribed',
      eventData: {
        userAgent,
        ipAddress
      },
      timestamp: new Date()
    };

    // Get the original email record
    const originalEmail = await db.collection('emailEvents').findOne({
      messageId,
      eventType: 'sent'
    });

    if (originalEmail) {
      event.recipientEmail = originalEmail.recipientEmail;
      event.subject = originalEmail.subject;
      event.templateId = originalEmail.templateId;
      event.templateName = originalEmail.templateName;
      event.campaignId = originalEmail.campaignId;
      event.userId = originalEmail.userId;

      await db.collection('emailEvents').insertOne(event);

      // Update campaign stats
      if (originalEmail.campaignId) {
        await db.collection('emailCampaigns').updateOne(
          { _id: new ObjectId(originalEmail.campaignId) },
          { 
            $inc: { unsubscribedCount: 1 },
            $set: { updatedAt: new Date() }
          }
        );
      }
    }
  }

  /**
   * Get email analytics for admin dashboard
   */
  public async getEmailAnalytics(
    startDate?: Date,
    endDate?: Date,
    templateId?: string,
    campaignId?: string
  ): Promise<{
    totalSent: number;
    totalDelivered: number;
    totalOpened: number;
    totalClicked: number;
    totalBounced: number;
    totalUnsubscribed: number;
    totalSpam: number;
    openRate: number;
    clickRate: number;
    bounceRate: number;
    unsubscribeRate: number;
    spamRate: number;
    eventsByDate: Array<{
      date: string;
      sent: number;
      opened: number;
      clicked: number;
      bounced: number;
    }>;
    topTemplates: Array<{
      templateName: string;
      sent: number;
      opened: number;
      clicked: number;
      openRate: number;
      clickRate: number;
    }>;
  }> {
    const { db } = await connectToDatabase();
    
    const matchStage: any = {};
    if (startDate || endDate) {
      matchStage.timestamp = {};
      if (startDate) matchStage.timestamp.$gte = startDate;
      if (endDate) matchStage.timestamp.$lte = endDate;
    }
    if (templateId) matchStage.templateId = templateId;
    if (campaignId) matchStage.campaignId = campaignId;

    // Get event counts
    const eventCounts = await (db.collection('emailEvents') as any).aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    const counts = {
      sent: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      unsubscribed: 0,
      spam: 0
    };

    eventCounts.forEach(item => {
      counts[item._id as keyof typeof counts] = item.count;
    });

    // Calculate rates
    const totalSent = counts.sent;
    const openRate = totalSent > 0 ? (counts.opened / totalSent) * 100 : 0;
    const clickRate = totalSent > 0 ? (counts.clicked / totalSent) * 100 : 0;
    const bounceRate = totalSent > 0 ? (counts.bounced / totalSent) * 100 : 0;
    const unsubscribeRate = totalSent > 0 ? (counts.unsubscribed / totalSent) * 100 : 0;
    const spamRate = totalSent > 0 ? (counts.spam / totalSent) * 100 : 0;

    // Get events by date
    const eventsByDate = await (db.collection('emailEvents') as any).aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            eventType: '$eventType'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.date',
          events: {
            $push: {
              eventType: '$_id.eventType',
              count: '$count'
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]).toArray();

    const eventsByDateFormatted = eventsByDate.map(item => {
      const dateEvents = {
        date: item._id,
        sent: 0,
        opened: 0,
        clicked: 0,
        bounced: 0
      };
      
      item.events.forEach((event: any) => {
        if (dateEvents.hasOwnProperty(event.eventType)) {
          dateEvents[event.eventType as keyof typeof dateEvents] = event.count;
        }
      });
      
      return dateEvents;
    });

    // Get top templates
    const topTemplates = await (db.collection('emailEvents') as any).aggregate([
      { $match: { ...matchStage, eventType: 'sent' } },
      {
        $group: {
          _id: '$templateName',
          sent: { $sum: 1 }
        }
      },
      { $sort: { sent: -1 } },
      { $limit: 10 }
    ]).toArray();

    // Get open and click counts for each template
    for (const template of topTemplates) {
      const templateMatch = { ...matchStage, templateName: template._id };
      
      const opened = await db.collection('emailEvents').countDocuments({
        ...templateMatch,
        eventType: 'opened'
      });
      
      const clicked = await db.collection('emailEvents').countDocuments({
        ...templateMatch,
        eventType: 'clicked'
      });

      template.opened = opened;
      template.clicked = clicked;
      template.openRate = template.sent > 0 ? (opened / template.sent) * 100 : 0;
      template.clickRate = template.sent > 0 ? (clicked / template.sent) * 100 : 0;
    }

    return {
      totalSent,
      totalDelivered: counts.delivered,
      totalOpened: counts.opened,
      totalClicked: counts.clicked,
      totalBounced: counts.bounced,
      totalUnsubscribed: counts.unsubscribed,
      totalSpam: counts.spam,
      openRate,
      clickRate,
      bounceRate,
      unsubscribeRate,
      spamRate,
      eventsByDate: eventsByDateFormatted,
      topTemplates
    };
  }

  /**
   * Get recent email events for admin dashboard
   */
  public async getRecentEmailEvents(limit: number = 50): Promise<EmailEvent[]> {
    const { db } = await connectToDatabase();
    
    return await (db.collection('emailEvents') as any)
      .find({})
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
  }

  /**
   * Get email campaigns
   */
  public async getEmailCampaigns(): Promise<EmailCampaign[]> {
    const { db } = await connectToDatabase();
    
    return await db.collection('emailCampaigns')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
  }

  /**
   * Create a new email campaign
   */
  public async createEmailCampaign(
    name: string,
    templateId: string,
    templateName: string,
    subject: string,
    recipientCount: number
  ): Promise<string> {
    const { db } = await connectToDatabase();
    
    const campaign: EmailCampaign = {
      name,
      templateId,
      templateName,
      subject,
      recipientCount,
      sentCount: 0,
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      bouncedCount: 0,
      unsubscribedCount: 0,
      spamCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'draft'
    };

    const result = await db.collection('emailCampaigns').insertOne(campaign);
    return (result as any).insertedId.toString();
  }

  /**
   * Update campaign status
   */
  public async updateCampaignStatus(
    campaignId: string,
    status: EmailCampaign['status']
  ): Promise<void> {
    const { db } = await connectToDatabase();
    
    await db.collection('emailCampaigns').updateOne(
      { _id: new ObjectId(campaignId) },
      { 
        $set: { 
          status,
          updatedAt: new Date()
        }
      }
    );
  }
}

export default EmailTrackingService;
