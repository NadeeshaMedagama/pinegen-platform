import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { PACKAGE_AI_CODE_LIMITS } from '../../config/packages';

export async function POST(request: NextRequest) {
  try {
    const { email, promptInput, generatedCode, deviceType, promptedAt, repliedAt } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }
    // Processing click for email
    const { db } = await connectToDatabase();
    const now = new Date();
    const currentMonthKey = `${now.getUTCFullYear()}-${String(
      now.getUTCMonth() + 1
    ).padStart(2, '0')}`;
    let userPackage = await db.collection('userPackages').findOne({ email });

    if (!userPackage) {
      await db.collection('userPackages').insertOne({
        email,
        package: 'hobby',
        numberOfClicks: 0,
        numberOfThreads: 0,
        numberOfLogins: 0,
        numberOfAICodeGenerations: 0,
        aiCodeGenMonth: currentMonthKey,
        promptInputs: [],
        lastPromptAt: null,
        extraAICodeGenerations: 0,
      });
      userPackage = await db.collection('userPackages').findOne({ email });
    }

    if (userPackage?.aiCodeGenMonth !== currentMonthKey) {
      await db.collection('userPackages').updateOne(
        { email },
        {
          $set: {
            aiCodeGenMonth: currentMonthKey,
            numberOfClicks: 0,
            numberOfAICodeGenerations: 0,
          },
        }
      );
      userPackage = {
        ...userPackage,
        aiCodeGenMonth: currentMonthKey,
        numberOfClicks: 0,
        numberOfAICodeGenerations: 0,
      };
    }

    const packageType = (userPackage?.package || 'hobby').toLowerCase();
    const limit =
      PACKAGE_AI_CODE_LIMITS[packageType as keyof typeof PACKAGE_AI_CODE_LIMITS] ??
      PACKAGE_AI_CODE_LIMITS.hobby;
    // if (!userPackage) {
    //   // Create a new userPackages document for this user
    //   await db.collection('userPackages').insertOne({
    //     email,
    //     package: 'hobby',
    //     numberOfClicks: 0,
    //     numberOfThreads: 0,
    //     numberOfLogins: 0,
    //     numberOfAICodeGenerations: 0,
    //     extraAICodeGenerations: 0,
    //     promptInputs: (promptInput && generatedCode) ? [{ prompt: promptInput, generatedCode, createdAt: now, deviceType }] : [],
    //     lastPromptAt: (promptInput && generatedCode) ? now : null
    //   });
    //   userPackage = await db.collection('userPackages').findOne({ email });
    // }
    // const packageType = userPackage.package || 'hobby';
    // const limit = PACKAGE_AI_CODE_LIMITS[packageType] || 5;
    // // Block access if not renewed (monthly/yearly)
    // if ((packageType === 'pro' || packageType === 'business') && userPackage?.activatedDate) {
    //   const activated = new Date(userPackage.activatedDate);
    //   const billingType = userPackage.billingType || 'monthly';
    //   const nextBilling = new Date(activated);
    //   if (billingType === 'yearly') {
    //     nextBilling.setFullYear(nextBilling.getFullYear() + 1);
    //   } else {
    //     nextBilling.setMonth(nextBilling.getMonth() + 1);
    //   }
    //   if (now > nextBilling) {
    //     // Just block access, do not reset quotas here
    //     return NextResponse.json({ error: 'Your subscription has expired. Please renew your plan to continue using AI code generation.' }, { status: 403 });
    //   }
    // }
    
    //  // --- Yearly plan: Monthly quota reset on first use in new month ---
    //  if (userPackage.billingType === 'yearly' && userPackage.activatedDate) {
    //   const now = new Date();
    //   const activatedDate = new Date(userPackage.activatedDate);
    //   const lastQuotaResetDate = userPackage.lastQuotaResetDate ? new Date(userPackage.lastQuotaResetDate) : activatedDate;
    //   // Calculate the start of the current quota window
    //   let quotaWindowStart = new Date(activatedDate);
    //   while (quotaWindowStart <= now) {
    //     quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() + 1);
    //   }
    //   quotaWindowStart.setUTCMonth(quotaWindowStart.getUTCMonth() - 1);
    //   // If last reset was before the current window, reset quotas
    //   if (lastQuotaResetDate < quotaWindowStart) {
    //     await db.collection('userPackages').updateOne(
    //       { email },
    //       {
    //         $set: {
    //           numberOfAICodeGenerations: 0,
    //           numberOfClicks: 0,
    //           numberOfThreads: 0,
    //           numberOfLogins: 0,
    //           extraAICodeGenerations: 0,
    //           lastQuotaResetDate: quotaWindowStart.toISOString()
    //         }
    //       }
    //     );
    //     // Add notification for quota reset
    //     await db.collection('notifications').insertOne({
    //       email,
    //       type: 'quota_reset',
    //       message: 'Your monthly quota has been reset for your yearly plan.',
    //       createdAt: new Date().toISOString(),
    //       read: false,
    //       metadata: {
    //         package: userPackage.package,
    //         billingType: userPackage.billingType,
    //         resetDate: quotaWindowStart.toISOString()
    //       }
    //     });
    //     if (generatedCode && generatedCode.trim() !== '') {
    //       const update = { $inc: { numberOfAICodeGenerations: 1 } };
    //       if (promptInput && generatedCode) {
    //         update['$push'] = { promptInputs: { prompt: promptInput, generatedCode, createdAt: now, deviceType } };
    //         update['$set'] = { lastPromptAt: now };
    //       }
    //       await db.collection('userPackages').updateOne(
    //         { email },
    //         update
    //       );
    //     }
    //     return NextResponse.json({ success: true, usedExtra: false });
    //   }
    // }
    // Use extra generations first if available
    // if (userPackage.extraAICodeGenerations && userPackage.extraAICodeGenerations > 0) {
    //   if (generatedCode && generatedCode.trim() !== '') {
    //     const update = { $inc: { extraAICodeGenerations: -1 } };
    //     if (promptInput && generatedCode) {
    //       update['$push'] = { promptInputs: { prompt: promptInput, generatedCode, createdAt: now, deviceType } };
    //       update['$set'] = { lastPromptAt: now };
    //     }
    //     await db.collection('userPackages').updateOne(
    //       { email },
    //       update
    //     );
    //   }
    //   return NextResponse.json({ success: true, usedExtra: true });
    // }
    // Otherwise, use base plan quota
    // if (userPackage.numberOfAICodeGenerations >= limit) {
    //   return NextResponse.json({ error: 'Monthly AI code generation limit reached. Please wait for your next billing cycle or get extra code generations' }, { status: 403 });
    // }
    // Only increment if generatedCode is present and not empty
    const currentClicks = userPackage?.numberOfClicks ?? 0;

    if (
      limit !== Number.MAX_SAFE_INTEGER &&
      currentClicks >= limit
    ) {
        return NextResponse.json({ 
          error: 'General code generation limit reached. Please use the "Get Started" for more code generations',
          used: currentClicks,
          total: limit
        }, { status: 403 });
    }
    if (generatedCode && generatedCode.trim() !== '') {
      const update: any = { $inc: { numberOfClicks: 1, numberOfAICodeGenerations: 1 } };
      if (promptInput && generatedCode) {
        update['$push'] = { promptInputs: { prompt: promptInput, generatedCode, createdAt: now, deviceType, promptedAt, repliedAt, latencyMs: (promptedAt && repliedAt) ? (new Date(repliedAt).getTime() - new Date(promptedAt).getTime()) : undefined } };
        update['$set'] = { lastPromptAt: now };
        // Remove the prompt from pendingPrompts if it exists
        update['$pull'] = { pendingPrompts: { prompt: promptInput } };
      }
      await db.collection('userPackages').updateOne(
        { email },
        update
      );
    }

    // For pre-check, return success with credit usage info
    return NextResponse.json({ 
      success: true, 
      usedExtra: false,
      used: currentClicks,
      total: limit
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
} 
