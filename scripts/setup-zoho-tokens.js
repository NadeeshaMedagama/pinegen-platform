/**
 * Backend script to set up Zoho Mail tokens
 * Run this script to configure Zoho Mail integration without frontend UI
 * 
 * Usage:
 * 1. Get authorization code from Zoho OAuth flow manually
 * 2. Run: node scripts/setup-zoho-tokens.js [authorization_code]
 * 
 * Or set tokens directly if you have them:
 * 3. Run: node scripts/setup-zoho-tokens.js --set-tokens [access_token] [refresh_token] [expires_in]
 */

const { MongoClient } = require('mongodb');

// Zoho OAuth configuration. ZOHO_CLIENT_ID and ZOHO_CLIENT_SECRET come from the
// environment, e.g. node --env-file=.env.local scripts/setup-zoho-tokens.js ...
const ZOHO_CONFIG = {
  clientId: process.env.ZOHO_CLIENT_ID || '',
  clientSecret: process.env.ZOHO_CLIENT_SECRET || '',
  redirectUri: process.env.ZOHO_REDIRECT_URI || '',
  accountId: '887661758',
  senderEmail: 'info@pinegen.ai'
};

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database';

async function exchangeCodeForTokens(authCode) {
  const axios = require('axios');
  
  try {
    const oauthUrl = process.env.ZOHO_OAUTH_URL || 'https://accounts.zoho.com/oauth/v2/token';
    const response = await axios.post(oauthUrl, new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: ZOHO_CONFIG.clientId,
      client_secret: ZOHO_CONFIG.clientSecret,
      redirect_uri: ZOHO_CONFIG.redirectUri,
      code: authCode
    }), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    return response.data;
  } catch (error) {
    console.error('Error exchanging code for tokens:', error.response?.data || error.message);
    throw error;
  }
}

async function storeTokens(accessToken, refreshToken, expiresIn) {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db();
    
    const expiresAt = new Date(Date.now() + (expiresIn * 1000));
    const now = new Date();

    const tokenData = {
      service: 'zoho_mail',
      accessToken,
      refreshToken,
      expiresAt,
      createdAt: now,
      updatedAt: now
    };

    // Upsert token data
    await db.collection('zohoTokens').replaceOne(
      { service: 'zoho_mail' },
      tokenData,
      { upsert: true }
    );

    }`);
    
  } finally {
    await client.close();
  }
}

function printAuthUrl() {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: ZOHO_CONFIG.clientId,
    scope: 'ZohoMail.messages.CREATE',
    redirect_uri: ZOHO_CONFIG.redirectUri,
    access_type: 'offline'
  });

  const authUrl = `https://accounts.zoho.com/oauth/v2/auth?${params.toString()}`;
  
  }

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    printAuthUrl();
    return;
  }

  if (args[0] === '--set-tokens') {
    if (args.length !== 4) {
      console.error('❌ Usage: --set-tokens [access_token] [refresh_token] [expires_in]');
      process.exit(1);
    }
    
    const [, accessToken, refreshToken, expiresIn] = args;
    await storeTokens(accessToken, refreshToken, parseInt(expiresIn));
    return;
  }

  // Exchange authorization code for tokens
  const authCode = args[0];
  
  try {
    const tokens = await exchangeCodeForTokens(authCode);
    
    await storeTokens(tokens.access_token, tokens.refresh_token, tokens.expires_in);
    
    } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}