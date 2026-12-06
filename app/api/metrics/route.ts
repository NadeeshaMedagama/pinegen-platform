/**
 * Prometheus Metrics Endpoint
 * 
 * This endpoint exposes Prometheus metrics in the standard format.
 * Prometheus scrapes this endpoint to collect metrics.
 * 
 * Access: GET /api/metrics
 */

import { NextResponse } from 'next/server';
import { getMetrics, getMetricsContentType } from '@/lib/prometheus';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const metrics = await getMetrics();
    
    return new NextResponse(metrics, {
      status: 200,
      headers: {
        'Content-Type': getMetricsContentType(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Error generating metrics:', error);
    
    return new NextResponse(
      `# Error generating metrics: ${error instanceof Error ? error.message : String(error)}`,
      {
        status: 500,
        headers: {
          'Content-Type': 'text/plain',
        },
      }
    );
  }
}

