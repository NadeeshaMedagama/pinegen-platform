import axios from 'axios';

interface ZohoTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

interface ZohoEmailRequest {
  toAddress: string[];
  subject: string;
  content: string;
  ccAddress?: string[];
  bccAddress?: string[];
  mailFormat?: 'html' | 'plain';
  fromAddress?: string;
  replyTo?: string;
}

interface ZohoEmailResponse {
  data: {
    message: string;
    messageId: string;
  };
  status: {
    code: number;
    description: string;
  };
}

class ZohoMailService {
  private static instance: ZohoMailService;
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;
  private accountId: string;
  private accountValidated: boolean = false;
  private apiBaseUrl: string;
  private selectedFromEmail: string | null = null;
  private senderEmail: string;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiresAt: number | null = null;

  constructor() {
    this.clientId = process.env.ZOHO_CLIENT_ID ?? '';
    this.clientSecret = process.env.ZOHO_CLIENT_SECRET ?? '';
    this.redirectUri = process.env.ZOHO_REDIRECT_URI ?? '';
    // Default accountId may be outdated; we will validate and override dynamically
    this.accountId = '887661758';
    this.senderEmail = 'info@pinegen.ai';
    this.apiBaseUrl = process.env.ZOHO_MAIL_API_URL || 'https://mail.zoho.com';
  }

  public static getInstance(): ZohoMailService {
    if (!ZohoMailService.instance) {
      ZohoMailService.instance = new ZohoMailService();
    }
    return ZohoMailService.instance;
  }

  /**
   * Exchange authorization code for access and refresh tokens
   * @param code Authorization code from Zoho OAuth redirect
   * @returns Token response from Zoho
   */
  public async getAccessToken(code: string): Promise<ZohoTokens> {
    try {
      const oauthUrl = process.env.ZOHO_OAUTH_URL || 'https://accounts.zoho.com/oauth/v2/token';
      const response = await axios.post(oauthUrl, new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        code: code
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const tokens = response.data as ZohoTokens;
      
      // Store tokens and expiration time
      this.accessToken = tokens.access_token;
      this.refreshToken = tokens.refresh_token;
      this.tokenExpiresAt = Date.now() + (tokens.expires_in * 1000);
      
      return tokens;
    } catch (error) {
      console.error('Error getting access token:', error);
      throw new Error('Failed to get access token from Zoho');
    }
  }

  /**
   * Refresh the access token using the refresh token
   * @returns New access token
   */
  private async refreshAccessToken(): Promise<string> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const oauthUrl = process.env.ZOHO_OAUTH_URL || 'https://accounts.zoho.com/oauth/v2/token';
      const response = await axios.post(oauthUrl, new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const tokenData = response.data;
      this.accessToken = tokenData.access_token;
      this.tokenExpiresAt = Date.now() + (tokenData.expires_in * 1000);
      
      return this.accessToken;
    } catch (error) {
      console.error('Error refreshing access token:', error);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Check if the current access token is valid and not expired
   * @returns True if token is valid
   */
  private isTokenValid(): boolean {
    return !!(this.accessToken && this.tokenExpiresAt && Date.now() < this.tokenExpiresAt - 60000); // 1 minute buffer
  }

  /**
   * Ensure we have a valid access token, refresh if needed
   * @returns Valid access token
   */
  private async ensureValidToken(): Promise<string> {
    if (this.isTokenValid()) {
      return this.accessToken!;
    }

    if (this.refreshToken) {
      return await this.refreshAccessToken();
    }

    throw new Error('No valid Zoho tokens available. Please re-authenticate via admin dashboard → Zoho Mail Setup.');
  }

  /**
   * Ensure accountId matches the authenticated user's available accounts.
   * If a preferred fromAddress is provided, attempt to select that account.
   */
  private async ensureAccountId(preferredFromAddress?: string): Promise<void> {
    if (this.accountValidated && this.accountId) {
      return;
    }
    try {
      const accessToken = await this.ensureValidToken();
      const resp = await axios.get(`${this.apiBaseUrl}/api/accounts`, {
        headers: {
          Authorization: `Zoho-oauthtoken ${accessToken}`,
          Accept: 'application/json'
        },
        timeout: 15000
      });
      const data = resp.data;
      // Attempt to locate accounts array in common shapes
      let accounts: any[] = [];
      if (Array.isArray(data)) accounts = data;
      else if (Array.isArray(data?.data)) accounts = data.data;
      else if (Array.isArray(data?.accounts)) accounts = data.accounts;
      else if (Array.isArray(data?.data?.accounts)) accounts = data.data.accounts;

      if (!accounts || accounts.length === 0) {
        console.warn('[ZOHO] No accounts returned for authenticated user');
        // Do not mark validated to allow retry later
        return;
      }

      // Try to find by preferred from address
      let selected = accounts.find((acc: any) => {
        const email = acc?.emailAddress || acc?.primaryEmailAddress || acc?.fromAddress || acc?.displayName;
        return (
          typeof preferredFromAddress === 'string' &&
          typeof email === 'string' &&
          email.toLowerCase() === preferredFromAddress.toLowerCase()
        );
      });

      if (!selected) {
        selected = accounts[0];
      }

      const newAccountId = String(selected?.accountId ?? selected?.id ?? selected?.zuid ?? '').replace(/[^0-9]/g, '');
      if (newAccountId) {
        if (this.accountId !== newAccountId) {
          console.info('[ZOHO] Switched accountId after account validation', {
            previousAccountId: this.accountId,
            newAccountId
          });
        }
        this.accountId = newAccountId;
        const selEmail = selected?.emailAddress || selected?.primaryEmailAddress || selected?.fromAddress;
        this.selectedFromEmail = typeof selEmail === 'string' ? selEmail : this.selectedFromEmail;
      } else {
        console.warn('[ZOHO] Could not extract accountId from accounts response');
      }
      this.accountValidated = true;
    } catch (err) {
      console.error('[ZOHO] Failed to validate accountId from /api/accounts:', err);
      // Proceed with existing accountId; allow future attempts to re-validate
      this.accountValidated = false;
    }
  }

  /**
   * Send email using Zoho Mail API
   * @param toAddresses Array of recipient email addresses
   * @param subject Email subject
   * @param content Email content/body
   * @param options Additional email options
   * @returns Zoho email response
   */
  public async sendEmail(
    toAddresses: string[], 
    subject: string, 
    content: string,
    options: {
      ccAddresses?: string[];
      bccAddresses?: string[];
      mailFormat?: 'html' | 'plain';
      fromAddress?: string;
      replyTo?: string;
    } = {}
  ): Promise<ZohoEmailResponse> {
    try {
      // Ensure we have a valid access token
      const accessToken = await this.ensureValidToken();
      await this.ensureAccountId(options.fromAddress || this.senderEmail);

      // Build JSON payload per Zoho docs (messages API accepts JSON)
      const mailFormat = options.mailFormat === 'html' ? 'html' : 'plaintext';
      const payload: any = {
        fromAddress: options.fromAddress || this.selectedFromEmail || this.senderEmail,
        toAddress: toAddresses.join(','),
        subject,
        content,
        mailFormat,
        encoding: 'UTF-8'
      };
      if (options.ccAddresses && options.ccAddresses.length > 0) {
        payload.ccAddress = options.ccAddresses.join(',');
      }
      if (options.bccAddresses && options.bccAddresses.length > 0) {
        payload.bccAddress = options.bccAddresses.join(',');
      }
      if (options.replyTo) {
        payload.replyTo = options.replyTo;
      }

      // Debug logging
      console.info('[ZOHO] Sending message request', {
        apiBaseUrl: this.apiBaseUrl,
        accountId: this.accountId,
        recipientCount: toAddresses.length,
        hasCc: Boolean(options.ccAddresses?.length),
        hasBcc: Boolean(options.bccAddresses?.length)
      });
      // Send with proper multipart/form-data headers
      const apiUrl = `${this.apiBaseUrl}/api/accounts/${this.accountId}/messages`;
      const response = await axios.post(apiUrl, payload, {
        headers: {
          'Authorization': `Zoho-oauthtoken ${accessToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 30000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      });

      console.info('[ZOHO] Message sent successfully');
      return response.data as ZohoEmailResponse;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          // Token expired, try to refresh and retry once
          try {
            await this.refreshAccessToken();
            // Retry with refreshed token - recreate the request
            const newAccessToken = await this.ensureValidToken();
            
            const retryPayload = {
              fromAddress: options.fromAddress || this.senderEmail,
              toAddress: toAddresses.join(','),
              subject,
              content,
              mailFormat: options.mailFormat === 'html' ? 'html' : 'plaintext',
              encoding: 'UTF-8',
              ...(options.ccAddresses && options.ccAddresses.length > 0 ? { ccAddress: options.ccAddresses.join(',') } : {}),
              ...(options.bccAddresses && options.bccAddresses.length > 0 ? { bccAddress: options.bccAddresses.join(',') } : {}),
              ...(options.replyTo ? { replyTo: options.replyTo } : {})
            } as any;

            const retryResponse = await axios.post(
              `https://mail.zoho.com/api/accounts/${this.accountId}/messages`,
              retryPayload,
              {
                headers: {
                  'Authorization': `Zoho-oauthtoken ${newAccessToken}`,
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
                },
                timeout: 30000,
                maxBodyLength: Infinity,
                maxContentLength: Infinity
              }
            );
            
            console.info('[ZOHO] Message sent successfully after token refresh');
            return retryResponse.data as ZohoEmailResponse;
          } catch (refreshError) {
            console.error('❌ [ZOHO] Failed to refresh token and retry:', refreshError);
            throw new Error('Authentication failed. Please re-authenticate with Zoho.');
          }
        }
        
        console.error('❌ [ZOHO-API] Full error details:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          headers: error.response?.headers,
          url: error.config?.url,
          method: error.config?.method,
          requestData: error.config?.data
        });
        // If INVALID_INPUTSTREAM persists, surface error; JSON is the documented format
        throw new Error(`Zoho API error: ${error.response?.data?.message || error.message}`);
      }
      
      console.error('Error sending email:', error);
      throw new Error('Failed to send email via Zoho');
    }
  }

  /**
   * Example: Send plain text email
   */
  public async sendPlainTextEmail(
    toAddresses: string[],
    subject: string,
    content: string,
    fromAddress?: string
  ): Promise<ZohoEmailResponse> {
    return this.sendEmail(toAddresses, subject, content, {
      mailFormat: 'plain',
      fromAddress: fromAddress
    });
  }

  /**
   * Example: Send HTML email
   */
  public async sendHtmlEmail(
    toAddresses: string[],
    subject: string,
    htmlContent: string,
    fromAddress?: string
  ): Promise<ZohoEmailResponse> {
    return this.sendEmail(toAddresses, subject, htmlContent, {
      mailFormat: 'html',
      fromAddress: fromAddress
    });
  }

  /**
   * Send emails to multiple recipients individually (one email per recipient)
   * @param recipients Array of recipient objects with email and optional user data
   * @param subject Email subject (supports placeholders)
   * @param content Email content (supports placeholders)
   * @param options Additional email options
   * @returns Array of results for each email sent
   */
  public async sendBulkEmails(
    recipients: Array<{
      email: string;
      name?: string;
      [key: string]: any;
    }>,
    subject: string,
    content: string,
    options: {
      mailFormat?: 'html' | 'plain';
      fromAddress?: string;
      replyTo?: string;
      replacePlaceholders?: (text: string, user: any) => string;
    } = {}
  ): Promise<Array<{
    email: string;
    success: boolean;
    messageId?: string;
    error?: string;
  }>> {
    const results = [];
    
    for (const recipient of recipients) {
      try {
        if (!recipient.email) {
          results.push({
            email: recipient.email || 'unknown',
            success: false,
            error: 'No email address provided'
          });
          continue;
        }

        // Replace placeholders if function provided
        let finalSubject = subject;
        let finalContent = content;
        
        if (options.replacePlaceholders) {
          finalSubject = options.replacePlaceholders(subject, recipient);
          finalContent = options.replacePlaceholders(content, recipient);
        }

        // Send individual email
        const response = await this.sendEmail(
          [recipient.email],
          finalSubject,
          finalContent,
          {
            mailFormat: options.mailFormat || 'plain',
            fromAddress: options.fromAddress,
            replyTo: options.replyTo
          }
        );

        results.push({
          email: recipient.email,
          success: true,
          messageId: response.data.messageId
        });

        // Add small delay between emails to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`❌ [ZOHO] Failed to send email to ${recipient.email}:`, error);
        results.push({
          email: recipient.email,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return results;
  }

  /**
   * Send email transmission using Zoho Campaigns Transmission API
   * @param transmissionName Name of the transmission
   * @param subject Email subject
   * @param content Email content/body
   * @param recipients Array of recipient email addresses
   * @param options Additional transmission options
   * @returns Transmission sending response
   */
  public async sendTransmissionEmail(
    transmissionName: string,
    subject: string,
    content: string,
    recipients: Array<{
      email: string;
      name?: string;
      [key: string]: any;
    }>,
    options: {
      fromEmail?: string;
      fromName?: string;
      replyTo?: string;
      mailFormat?: 'html' | 'plain';
      replacePlaceholders?: (text: string, user: any) => string;
      scheduleAt?: number;
    } = {}
  ): Promise<{
    transmissionId: string;
    messageId: string;
    success: boolean;
    error?: string;
    acceptedRecipients?: number;
    rejectedRecipients?: number;
  }> {
    try {
      const accessToken = await this.ensureValidToken();
      
      // Prepare recipients data
      const recipientsData = recipients.map(recipient => {
        // Replace placeholders if function provided
        let finalSubject = subject;
        let finalContent = content;
        
        if (options.replacePlaceholders) {
          finalSubject = options.replacePlaceholders(subject, recipient);
          finalContent = options.replacePlaceholders(content, recipient);
        }

        return {
          address: recipient.email,
          name: recipient.name || recipient.email.split('@')[0],
          additional_data: {
            ...recipient,
            package: recipient.package || 'unknown',
            source: 'verified-users-bulk'
          },
          merge_data: {
            first_name: recipient.name || recipient.email.split('@')[0],
            email: recipient.email,
            ...recipient
          }
        };
      });

      // Prepare transmission data according to Zoho Campaigns API
      const transmissionData: any = {
        transmission_name: transmissionName,
        recipients: recipientsData,
        content: {
          from: {
            address: options.fromEmail || this.senderEmail,
            name: options.fromName || 'PineGen AI'
          },
          subject: subject,
          html: options.mailFormat === 'html' ? content : undefined,
          text: options.mailFormat === 'plain' ? content : undefined
        },
        options: {
          open_tracking: "enabled",
          click_tracking: "enabled"
        }
      };

      // Add reply-to if provided
      if (options.replyTo) {
        transmissionData.content.reply_to = options.replyTo;
      }

      // Add schedule if provided
      if (options.scheduleAt) {
        transmissionData.options.schedule_at = options.scheduleAt;
      }

      // Send transmission using Zoho Campaigns Transmission API
      const campaignsUrl = process.env.ZOHO_CAMPAIGNS_API_URL || 'https://campaigns.zoho.com/emailapi/v2';
      const response = await axios.post(
        `${campaignsUrl}/transmission`,
        transmissionData,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const responseData = response.data;
      
      // Check for success response - multiple possible success indicators
      if (responseData.response?.code === 200001 || responseData.transmission_id || responseData.success) {
        return {
          transmissionId: responseData.transmission_id,
          messageId: `transmission_${responseData.transmission_id}`,
          success: true,
          acceptedRecipients: responseData.accepted_recipients || 0,
          rejectedRecipients: responseData.rejected_recipients || 0
        };
      } else {
        console.error('❌ [ZOHO CAMPAIGNS] Transmission failed with response:', responseData);
        throw new Error(`Transmission failed: ${responseData.response?.message || responseData.message || 'Unknown error'}`);
      }

    } catch (error) {
      console.error('❌ [ZOHO CAMPAIGNS] Error sending transmission:', error);
      
      if (axios.isAxiosError(error)) {
        console.error('🔍 [ZOHO CAMPAIGNS] Axios error details:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data
        });
        
        if (error.response?.data?.errors) {
          const errors = error.response.data.errors;
          const errorMessage = errors.map((err: any) => `${err.code}: ${err.message}`).join(', ');
          return {
            transmissionId: '',
            messageId: '',
            success: false,
            error: errorMessage
          };
        }
        
        if (error.response?.data?.message) {
          return {
            transmissionId: '',
            messageId: '',
            success: false,
            error: error.response.data.message
          };
        }
      }
      
      return {
        transmissionId: '',
        messageId: '',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send bulk emails using Zoho Campaigns Transmission API (alternative to sendBulkEmails)
   * @param recipients Array of recipients
   * @param subject Email subject
   * @param content Email content
   * @param options Additional options
   * @returns Transmission sending results
   */
  public async sendBulkEmailsViaTransmission(
    recipients: Array<{
      email: string;
      name?: string;
      [key: string]: any;
    }>,
    subject: string,
    content: string,
    options: {
      mailFormat?: 'html' | 'plain';
      fromAddress?: string;
      fromName?: string;
      replyTo?: string;
      replacePlaceholders?: (text: string, user: any) => string;
      scheduleAt?: number;
    } = {}
  ): Promise<{
    transmissionId: string;
    messageId: string;
    success: boolean;
    error?: string;
    acceptedRecipients?: number;
    rejectedRecipients?: number;
  }> {
    const transmissionName = `Bulk Email - ${new Date().toISOString()}`;
    
    return this.sendTransmissionEmail(
      transmissionName,
      subject,
      content,
      recipients,
      {
        fromEmail: options.fromAddress,
        fromName: options.fromName,
        replyTo: options.replyTo,
        mailFormat: options.mailFormat,
        replacePlaceholders: options.replacePlaceholders,
        scheduleAt: options.scheduleAt
      }
    );
  }

  /**
   * Set tokens manually (useful for loading from database/storage)
   * @param accessToken The access token
   * @param refreshToken The refresh token
   * @param expiresIn Token expiration time in seconds
   */
  public setTokens(accessToken: string, refreshToken: string, expiresIn?: number): void {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    if (expiresIn) {
      this.tokenExpiresAt = Date.now() + (expiresIn * 1000);
    }
  }

  /**
   * Get current tokens (for storage)
   * @returns Current token information
   */
  public getTokens(): {
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: number | null;
  } {
    return {
      accessToken: this.accessToken,
      refreshToken: this.refreshToken,
      expiresAt: this.tokenExpiresAt
    };
  }

  /**
   * Initialize service with pre-configured tokens
   * Call this method to set up the service with existing tokens from storage
   * @returns True if initialization was successful
   */
  public async initializeFromStorage(): Promise<boolean> {
    try {
      const ZohoTokenManager = (await import('./zohoTokenManager')).default;
      const tokenManager = ZohoTokenManager.getInstance();
      
      const isValid = await tokenManager.areTokensValid();
      
      if (isValid) {
        await tokenManager.initializeServiceTokens(this);
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('     💥 [ZOHO-SERVICE] Error initializing from storage:', error);
      return false;
    }
  }



  /**
   * Generate OAuth authorization URL (for manual setup if needed)
   * @param scopes OAuth scopes required
   * @returns Authorization URL
   */
  public getAuthUrl(scopes: string[] = ['ZohoMail.messages.ALL', 'ZohoMail.accounts.READ']): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      scope: scopes.join(','),
      redirect_uri: this.redirectUri,
      access_type: 'offline'
    });

    return `https://accounts.zoho.com/oauth/v2/auth?${params.toString()}`;
  }

  /**
   * Create webhook for email tracking
   * @param webhookUrl The URL where webhook notifications will be sent
   * @param webhookName Name for the webhook
   * @returns Webhook creation response
   */
  public async createEmailTrackingWebhook(webhookUrl: string, webhookName: string = 'Email Tracking Webhook'): Promise<any> {
    try {
      const accessToken = await this.ensureValidToken();
      
      const webhookData = {
        name: webhookName,
        type: 'POST',
        url: webhookUrl,
        webhook_actions: [
          'email_delivered',
          'bounce',
          'spam',
          'email_open',
          'email_click',
          'unsubscribed'
        ],
        custom_headers: {
          headers: {
            'Webhook-Type': 'Email-Tracking'
          },
          status: true
        },
        custom_data: {
          data: {
            source: 'pinegen-email-tracking',
            environment: 'production'
          },
          status: true
        }
      };

      console.info('[ZOHO] Creating email tracking webhook', {
        webhookName,
        webhookUrl
      });

      const campaignsUrl = process.env.ZOHO_CAMPAIGNS_API_URL || 'https://campaigns.zoho.com/emailapi/v2';
      const response = await axios.post(
        `${campaignsUrl}/settings/webhook`,
        webhookData,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('❌ [ZOHO] Error creating webhook:', error);
      throw new Error('Failed to create email tracking webhook');
    }
  }

  /**
   * Get all webhooks
   * @returns List of webhooks
   */
  public async getWebhooks(): Promise<any> {
    try {
      const accessToken = await this.ensureValidToken();
      
      const campaignsUrl = process.env.ZOHO_CAMPAIGNS_API_URL || 'https://campaigns.zoho.com/emailapi/v2';
      const response = await axios.get(
        `${campaignsUrl}/settings/webhook`,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('❌ [ZOHO] Error getting webhooks:', error);
      throw new Error('Failed to get webhooks');
    }
  }

  /**
   * Delete webhook
   * @param webhookId The webhook ID to delete
   * @returns Deletion response
   */
  public async deleteWebhook(webhookId: string): Promise<any> {
    try {
      const accessToken = await this.ensureValidToken();
      
      const response = await axios.delete(
        `https://campaigns.zoho.com/emailapi/v2/settings/webhook/${webhookId}`,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('❌ [ZOHO] Error deleting webhook:', error);
      throw new Error('Failed to delete webhook');
    }
  }


}

export default ZohoMailService;