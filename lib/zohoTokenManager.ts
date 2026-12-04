import { connectToDatabase } from './mongodb';
import { Collection } from 'mongodb';

interface StoredTokens {
  _id?: string;
  service: 'zoho_mail';
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

class ZohoTokenManager {
  private static instance: ZohoTokenManager;
  private collectionName = 'zohoTokens';

  private constructor() {}

  public static getInstance(): ZohoTokenManager {
    if (!ZohoTokenManager.instance) {
      ZohoTokenManager.instance = new ZohoTokenManager();
    }
    return ZohoTokenManager.instance;
  }

  /**
   * Store tokens in database
   * @param accessToken The access token
   * @param refreshToken The refresh token
   * @param expiresIn Token expiration time in seconds
   */
  public async storeTokens(accessToken: string, refreshToken: string, expiresIn: number): Promise<void> {
    try {
      const { db } = await connectToDatabase();
      const expiresAt = new Date(Date.now() + (expiresIn * 1000));
      const now = new Date();

      const tokenData: StoredTokens = {
        service: 'zoho_mail',
        accessToken,
        refreshToken,
        expiresAt,
        createdAt: now,
        updatedAt: now
      };

      // Upsert token data (update if exists, insert if not)
      await (db.collection(this.collectionName) as Collection).replaceOne(
        { service: 'zoho_mail' },
        tokenData,
        { upsert: true }
      );

      } catch (error) {
      console.error('Error storing Zoho tokens:', error);
      throw new Error('Failed to store tokens');
    }
  }

  /**
   * Retrieve tokens from database
   * @returns Stored token data or null if not found
   */
  public async getTokens(): Promise<StoredTokens | null> {
    try {
      const { db } = await connectToDatabase();
      const tokenData = await db.collection(this.collectionName).findOne({
        service: 'zoho_mail'
      }) as StoredTokens | null;

      return tokenData;
    } catch (error) {
      console.error('Error retrieving Zoho tokens:', error);
      return null;
    }
  }

  /**
   * Update access token (when refreshed)
   * @param accessToken New access token
   * @param expiresIn Token expiration time in seconds
   */
  public async updateAccessToken(accessToken: string, expiresIn: number): Promise<void> {
    try {
      const { db } = await connectToDatabase();
      const expiresAt = new Date(Date.now() + (expiresIn * 1000));

      await db.collection(this.collectionName).updateOne(
        { service: 'zoho_mail' },
        {
          $set: {
            accessToken,
            expiresAt,
            updatedAt: new Date()
          }
        }
      );

      } catch (error) {
      console.error('Error updating access token:', error);
      throw new Error('Failed to update access token');
    }
  }

  /**
   * Check if stored tokens are valid (not expired)
   * @returns True if tokens exist and are not expired
   */
  public async areTokensValid(): Promise<boolean> {
    try {
      const tokens = await this.getTokens();
      
      if (!tokens) {
        return false;
      }

      // Check if token expires in more than 1 minute (buffer)
      const now = new Date();
      const expiresAt = new Date(tokens.expiresAt);
      const bufferTime = 60 * 1000; // 1 minute buffer
      const timeUntilExpiry = expiresAt.getTime() - now.getTime();
      console.info('       [TOKEN-MANAGER] Token validity check', {
        expiresAt: expiresAt.toISOString(),
        timeUntilExpiryMinutes: Math.floor(timeUntilExpiry / (1000 * 60))
      });

      const isValid = expiresAt.getTime() > (now.getTime() + bufferTime);
      return isValid;
    } catch (error) {
      console.error('       💥 [TOKEN-MANAGER] Error checking token validity:', error);
      return false;
    }
  }

  /**
   * Delete stored tokens
   */
  public async deleteTokens(): Promise<void> {
    try {
      const { db } = await connectToDatabase();
      await db.collection(this.collectionName).deleteOne({
        service: 'zoho_mail'
      });

      } catch (error) {
      console.error('Error deleting Zoho tokens:', error);
      throw new Error('Failed to delete tokens');
    }
  }

  /**
   * Initialize tokens from database and load into ZohoMailService
   * @param zohoService Instance of ZohoMailService
   * @returns True if tokens were loaded successfully
   */
  public async initializeServiceTokens(zohoService: any): Promise<boolean> {
    try {
      const tokens = await this.getTokens();
      if (!tokens) {
        return false;
      }

      // Calculate remaining time until expiration
      const now = Date.now();
      const expiresAt = new Date(tokens.expiresAt).getTime();
      const expiresIn = Math.max(0, Math.floor((expiresAt - now) / 1000));

      // Load tokens into service
      zohoService.setTokens(tokens.accessToken, tokens.refreshToken, expiresIn);
      
      return true;
    } catch (error) {
      console.error('Error initializing service tokens:', error);
      return false;
    }
  }
}

export default ZohoTokenManager;