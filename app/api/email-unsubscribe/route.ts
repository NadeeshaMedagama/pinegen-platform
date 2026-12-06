import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

// GET: Fetch unsubscribe data (returns JSON for the page component)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const email = searchParams.get('email');

    if (!token && !email) {
      // Support generic unsubscribe URLs in emails that don't include token/email.
      // The UI will prompt for email input in this case.
      return NextResponse.json(
        {
          requiresEmail: true,
          message: 'Please enter your email to unsubscribe.',
        },
        { status: 200 }
      );
    }

    const { db } = await connectToDatabase();
    
    // Find user by token or email
    let query: any = {};
    if (token) {
      query.emailUnsubscribeToken = token;
    } else if (email) {
      query.email = email;
    }

    const user = await db.collection('customers').findOne(query);

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid unsubscribe link. This link may have expired or is invalid.' },
        { status: 404 }
      );
    }

    // Check if already unsubscribed
    const isUnsubscribed = user.emailUnsubscribed === true;

    // Return JSON data for the page component
    return NextResponse.json({
      email: user.email,
      isUnsubscribed,
    });
  } catch (error) {
    console.error('Error in unsubscribe GET:', error);
    return NextResponse.json(
      { error: 'An error occurred. Please try again later or contact support.' },
      { status: 500 }
    );
  }
}

// POST: Process unsubscribe
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let finalToken: string | null = null;
    let finalEmail: string | null = null;

    // Handle form data (from HTML form submission)
    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      finalToken = formData.get('token') as string | null;
      finalEmail = formData.get('email') as string | null;
    } else {
      // Handle JSON body
      try {
        const jsonData = await request.json();
        finalToken = jsonData.token || null;
        finalEmail = jsonData.email || null;
      } catch {
        // If JSON parsing fails, try form data as fallback
        try {
          const formData = await request.formData();
          finalToken = formData.get('token') as string | null;
          finalEmail = formData.get('email') as string | null;
        } catch {
          // Both failed
        }
      }
    }

    if (!finalToken && !finalEmail) {
      return NextResponse.json({ error: 'Token or email required' }, { status: 400 });
    }

    const { db } = await connectToDatabase();
    
    let query: any = {};
    if (finalToken) {
      query.emailUnsubscribeToken = finalToken;
    } else {
      query.email = finalEmail;
    }

    // Mark user as unsubscribed
    const result = await db.collection('customers').updateOne(
      query,
      {
        $set: {
          emailUnsubscribed: true,
          emailUnsubscribedAt: new Date(),
        }
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: 'User not found. This unsubscribe link may be invalid.' },
        { status: 404 }
      );
    }

    // Get user email for confirmation
    const user = await db.collection('customers').findOne(query);
    const userEmail = user?.email || finalEmail || 'your email';

    // Return success JSON
    return NextResponse.json({
      success: true,
      email: userEmail,
      message: 'Successfully unsubscribed from promotional emails.',
    });
  } catch (error) {
    console.error('Error processing unsubscribe:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
