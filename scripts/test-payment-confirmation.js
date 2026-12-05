/**
 * Test script for Payment Confirmation Email System
 * 
 * Usage: node scripts/test-payment-confirmation.js
 * 
 * This script tests the complete payment confirmation email flow:
 * 1. Creates a test payment record in the database
 * 2. Creates a test customer record
 * 3. Calls the send-confirmation API
 * 4. Verifies the email was sent successfully
 */

const { MongoClient } = require('mongodb');

// Test configuration
const TEST_CONFIG = {
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database',
  apiUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  testCustomerId: 'cus_test_' + Date.now(),
  testEmail: 'test@example.com', // Change this to your test email
};

async function createTestData() {
  const client = new MongoClient(TEST_CONFIG.mongoUri);
  await client.connect();
  const db = client.db();

  // Create test customer
  await db.collection('customers').insertOne({
    email: TEST_CONFIG.testEmail,
    firstName: 'Test',
    name: 'Test User',
    stripeCustomerId: TEST_CONFIG.testCustomerId,
    isVerified: true,
    hasSetPassword: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    status: 'Active'
  });

  // Create test payment
  await db.collection('payments').insertOne({
    stripeCustomerId: TEST_CONFIG.testCustomerId,
    email: TEST_CONFIG.testEmail,
    stripeSessionId: 'cs_test_' + Date.now(),
    amount: 29.99,
    currency: 'usd',
    paymentStatus: 'paid',
    paymentIntent: 'pi_test_1234567890',
    package: 'pro',
    billingType: 'monthly',
    paidAt: new Date().toISOString(),
    isAutoRenewal: false,
    subscriptionId: null,
    nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
  });

  await client.close();
  }

async function testEmailSending() {
  try {
    const response = await fetch(`${TEST_CONFIG.apiUrl}/api/send-confirmation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        stripeCustomerId: TEST_CONFIG.testCustomerId
      })
    });

    const result = await response.json();
    
    if (response.ok) {
      );
    } else {
      );
    }
  } catch (error) {
    console.error('❌ Network error:', error.message);
  }
}

async function cleanupTestData() {
  const client = new MongoClient(TEST_CONFIG.mongoUri);
  await client.connect();
  const db = client.db();

  await db.collection('customers').deleteOne({ 
    stripeCustomerId: TEST_CONFIG.testCustomerId 
  });
  
  await db.collection('payments').deleteOne({ 
    stripeCustomerId: TEST_CONFIG.testCustomerId 
  });
  
  // Also clean up any email logs
  await db.collection('emailLogs').deleteMany({ 
    stripeCustomerId: TEST_CONFIG.testCustomerId 
  });

  await client.close();
  }

async function testHealthCheck() {
  try {
    const response = await fetch(`${TEST_CONFIG.apiUrl}/api/send-confirmation`, {
      method: 'GET'
    });

    const result = await response.json();
    );
  } catch (error) {
    console.error('❌ API health check failed:', error.message);
  }
}

async function runTests() {
  try {
    // 1. Health check
    await testHealthCheck();
    // 2. Create test data
    await createTestData();
    // 3. Test email sending
    await testEmailSending();
    // 4. Cleanup
    await cleanupTestData();
    } catch (error) {
    console.error('💥 Test failed:', error);
    
    // Attempt cleanup even on failure
    try {
      await cleanupTestData();
    } catch (cleanupError) {
      console.error('⚠️  Cleanup also failed:', cleanupError.message);
    }
  }
}

// Check environment variables
if (!process.env.MONGODB_URI) {
  console.warn('⚠️  MONGODB_URI not set, using default localhost');
}

if (!process.env.RESEND_API_KEY) {
  console.error('❌ RESEND_API_KEY environment variable is required');
  process.exit(1);
}

// Run the tests
runTests();
