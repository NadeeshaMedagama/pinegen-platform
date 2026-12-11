import { Resend } from 'resend';
import { serverLogger } from '@/lib/serverLogger';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export interface EmailOptions {
  to: string | string[];
  from: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: any;
}

export class EmailService {
  private static isConfigured(): boolean {
    return !!process.env.RESEND_API_KEY;
  }

  public static async sendEmail(options: EmailOptions): Promise<EmailResult> {
    if (!this.isConfigured()) {
      await serverLogger.error(
        'RESEND_API_KEY is not set',
        new Error('Email service not configured'),
        { module: 'emailService' }
      );
      return { 
        success: false, 
        error: 'Email service is not configured. Please set RESEND_API_KEY environment variable.' 
      };
    }

    try {
      if (!resend) {
        throw new Error('Resend client not initialized');
      }

      const response = await resend.emails.send({
        to: options.to,
        from: options.from,
        subject: options.subject,
        html: options.html,
        text: options.text || this.htmlToText(options.html),
        ...(options.replyTo && { reply_to: options.replyTo }),
      });
      
      await serverLogger.info(
        `[EmailService] Successfully sent email`,
        { to: options.to, subject: options.subject, messageId: response.data?.id }
      );

      return {
        success: true,
        messageId: response.data?.id || 'unknown',
      };
    } catch (error: any) {
      await serverLogger.error(
        'Resend API Error',
        error,
        {
          code: error.code,
          response: error.response?.body || error.response,
          statusCode: error.statusCode || error.code || error.response?.statusCode,
        }
      );
      return {
        success: false,
        error: error.message || 'Failed to send email',
      };
    }
  }

  private static htmlToText(html: string): string {
    // Simple HTML to text conversion
    // Remove script and style tags and their content
    let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    // Remove HTML tags
    text = text.replace(/<[^>]*>/g, '');
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ');
    text = text.replace(/&amp;/g, '&');
    text = text.replace(/&lt;/g, '<');
    text = text.replace(/&gt;/g, '>');
    text = text.replace(/&quot;/g, '"');
    text = text.replace(/&#39;/g, "'");
    // Clean up whitespace
    text = text.replace(/\s+/g, ' ').trim();
    return text;
  }
}

