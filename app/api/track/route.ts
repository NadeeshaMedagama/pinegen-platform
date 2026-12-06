import { NextRequest, NextResponse } from 'next/server';
import { withValidation } from '@/lib/validation';
import { trackSchema } from '@/lib/validation-schemas';
import { serverLogger } from '@/lib/serverLogger';

// Real-time logging only; no database persistence for tracking data.

async function handleTrack(request: NextRequest, validatedData: {
  click?: boolean;
  promptInput?: string;
  deviceType?: string;
  event?: string;
  metadata?: any;
}) {
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';

  const { click, promptInput, deviceType, event, metadata } = validatedData;

  // Real-time log only (no DB save)
  await serverLogger.businessEvent("User tracking event", {
    ip,
    click: !!click,
    hasPromptInput: !!promptInput,
    deviceType,
    event,
    metadata: metadata ? JSON.stringify(metadata).substring(0, 500) : undefined,
  }, request);

  await serverLogger.info("User tracking (real-time only, not persisted)", {
    ip,
    deviceType,
    hasClick: !!click,
    hasPromptInput: !!promptInput,
  }, request);

  return NextResponse.json({ success: true, message: 'Track received (real-time only).' });
}

export const POST = withValidation(trackSchema, handleTrack); 