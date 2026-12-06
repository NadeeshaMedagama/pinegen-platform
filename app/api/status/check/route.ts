import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { serverLogger } from '@/lib/serverLogger';
import { healthStatus, healthCheckDuration } from '@/lib/prometheus';
import { monitorDatabaseHealth } from '@/lib/serverHealthMonitor';

/**
 * Status Check Endpoint
 * 
 * Uses internal health checks and Prometheus metrics.
 * Always shows live status - site is considered online if the API is responding.
 */
export async function GET() {
  try {
    const startTime = Date.now();
    let responseTime = 0;
    const healthChecks: Record<string, boolean> = {};

    try {
      // Check database health
      try {
        const dbStartTime = Date.now();
        await monitorDatabaseHealth();
        const dbDuration = Date.now() - dbStartTime;
        healthChecks.database = true;
        
        // Track in Prometheus
        healthCheckDuration.observe(
          { service: 'status', component: 'database' },
          dbDuration / 1000
        );
        healthStatus.set({ service: 'status', component: 'database' }, 1);
      } catch (dbErr: any) {
        // Database check failed, but site is still accessible
        healthChecks.database = false;
        healthStatus.set({ service: 'status', component: 'database' }, 0);
      }

      // System is considered healthy if API is responding
      healthChecks.system = true;
      healthChecks.api = true;
      
      responseTime = Date.now() - startTime;

      // Track overall health check in Prometheus
      healthCheckDuration.observe(
        { service: 'status', component: 'overall' },
        responseTime / 1000
      );
      healthStatus.set({ service: 'status', component: 'overall' }, 1);

      // Log server status check
      await serverLogger.serverHealth(
        'Server status check - Online',
        'healthy',
        {
          responseTime,
          healthChecks,
        }
      );

    } catch (err: any) {
      // Even if checks fail, site is still accessible (API is responding)
      responseTime = Date.now() - startTime;
      
      // Log but don't mark as offline
      await serverLogger.serverHealth(
        'Server status check completed',
        'healthy',
        {
          responseTime,
          error: err.message,
          healthChecks,
        }
      );
      
      // Still mark as healthy in Prometheus (API is responding)
      healthStatus.set({ service: 'status', component: 'overall' }, 1);
    }

    // Always return online status - if this API is responding, site is live
    return NextResponse.json({
      success: true,
      data: {
        isOnline: true, // Always online - API is responding
        responseTime,
        statusCode: 200,
        healthChecks,
        timestamp: new Date(),
        source: 'internal', // Using internal health checks
      },
    });

  } catch (error: any) {
    await serverLogger.error(
      'Status check endpoint error',
      error,
      {},
      undefined
    );
    
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
} 