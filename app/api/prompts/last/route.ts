import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    
    const { db } = await connectToDatabase();

    // Get user's IP for non-authenticated users
    let userIdentifier = email;
    if (!email) {
      const forwarded = request.headers.get('x-forwarded-for');
      const ip = forwarded ? forwarded.split(',')[0].trim() : 
                 request.headers.get('x-real-ip') || 
                 'unknown';
      userIdentifier = ip;
    }

    if (!userIdentifier || userIdentifier === 'unknown') {
      return NextResponse.json({ 
        success: true, 
        lastPrompt: null, 
        lastOutput: null 
      });
    }

    let lastPrompt = null;
    let lastOutput = null;

    if (email) {
      // For authenticated users, check userPackages
      const userPackage = await db.collection('userPackages').findOne({ email });
      
      if (userPackage) {
        // Check for pending prompts first
        if (userPackage.pendingPrompts && userPackage.pendingPrompts.length > 0) {
          const latestPending = userPackage.pendingPrompts[userPackage.pendingPrompts.length - 1];
          lastPrompt = {
            prompt: latestPending.prompt,
            createdAt: latestPending.createdAt,
            status: 'pending'
          };
        }
        
        // Check for last completed prompt with generated code
        if (userPackage.promptInputs && userPackage.promptInputs.length > 0) {
          const latestCompleted = userPackage.promptInputs[userPackage.promptInputs.length - 1];
          lastOutput = {
            prompt: latestCompleted.prompt,
            generatedCode: latestCompleted.generatedCode,
            createdAt: latestCompleted.createdAt,
            status: 'completed'
          };
          
          // If no pending prompt, use the last completed prompt
          if (!lastPrompt) {
            lastPrompt = {
              prompt: latestCompleted.prompt,
              createdAt: latestCompleted.createdAt,
              status: 'completed'
            };
          }
        }
      }
    } else {
      // For non-authenticated users, check userTracking
      const userTracking = await db.collection('userTracking').findOne({ ip: userIdentifier });
      
      if (userTracking && userTracking.promptInputs && userTracking.promptInputs.length > 0) {
        const latestPrompt = userTracking.promptInputs[userTracking.promptInputs.length - 1];
        
        if (typeof latestPrompt === 'string') {
          // Legacy format - just the prompt string
          lastPrompt = {
            prompt: latestPrompt,
            createdAt: userTracking.lastVisit || new Date(),
            status: 'unknown'
          };
        } else if (latestPrompt && latestPrompt.prompt) {
          // New format - object with prompt and metadata
          lastPrompt = {
            prompt: latestPrompt.prompt,
            createdAt: latestPrompt.createdAt || userTracking.lastVisit || new Date(),
            status: latestPrompt.status || 'unknown'
          };
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      lastPrompt,
      lastOutput
    });

  } catch (error: any) {
    console.error('Error retrieving last prompt:', error);
    return NextResponse.json({ 
      error: 'Failed to retrieve last prompt', 
      details: error.message 
    }, { status: 500 });
  }
}
