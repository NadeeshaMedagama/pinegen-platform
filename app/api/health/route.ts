import { NextRequest, NextResponse } from 'next/server';
import { serverLogger } from '@/lib/serverLogger';
import { connectToDatabase } from '@/lib/mongodb';
import { withMetrics, trackHealthCheck } from '@/lib/metricsMiddleware';

async function healthCheckHandler(req: NextRequest) {
  let dbStatus = 'unknown';
  let responseTime = 0;

  try {
    // Check database connection with metrics tracking
    const isHealthy = await trackHealthCheck(
      'api',
      'health-endpoint',
      async () => {
        const startTime = Date.now();
        const { db } = await connectToDatabase();
        await db.admin().ping();
        responseTime = Date.now() - startTime;
        dbStatus = 'connected';
        return true;
      }
    );
    
    // Log health check success
    await serverLogger.serverHealth(
      'Health check passed',
      'healthy',
      {
        responseTime,
        dbStatus,
        timestamp: new Date().toISOString(),
      }
    );

    return NextResponse.json(
      { 
        ok: true, 
        time: new Date().toISOString(),
        dbStatus,
        responseTime,
      },
      { status: 200, headers: { 'cache-control': 'no-store' } }
    );
  } catch (error: any) {
    dbStatus = 'disconnected';
    
    // Log health check failure
    await serverLogger.serverHealth(
      'Health check failed',
      'unhealthy',
      {
        responseTime,
        dbStatus,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      }
    );

    return NextResponse.json(
      { 
        ok: false, 
        time: new Date().toISOString(),
        dbStatus,
        responseTime,
        error: error instanceof Error ? error.message : 'Health check failed',
      },
      { status: 503, headers: { 'cache-control': 'no-store' } }
    );
  }
}

// Wrap with metrics tracking
export const GET = withMetrics(healthCheckHandler);