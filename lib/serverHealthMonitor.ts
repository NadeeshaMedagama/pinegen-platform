/**
 * Server Health Monitor
 * Monitors server health, detects threats, and logs system metrics
 * Integrated with Prometheus metrics
 */

import { serverLogger } from './serverLogger';
import { connectToDatabase } from './mongodb';
import {
  trackRateLimit,
  trackSuspiciousActivity,
  trackDatabaseQuery,
  healthStatus,
  healthCheckDuration,
} from './prometheus';

// Track request rates per IP
const requestRateMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_THRESHOLD = 100; // requests per minute

// Track suspicious patterns
const suspiciousIPs = new Map<string, { count: number; lastSeen: Date }>();

/**
 * Check for rate limiting violations
 */
export function checkRateLimit(ip: string): { allowed: boolean; reason?: string } {
  const now = Date.now();
  const record = requestRateMap.get(ip);

  if (!record || now > record.resetTime) {
    // Reset or create new record
    requestRateMap.set(ip, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW,
    });
    return { allowed: true };
  }

  record.count++;

  if (record.count > RATE_LIMIT_THRESHOLD) {
    // Track in Prometheus
    trackRateLimit(ip, 'unknown'); // Route will be set by caller if available
    
    // Log threat
    serverLogger.threatDetected(
      `Rate limit exceeded - ${record.count} requests in 1 minute`,
      'high',
      {
        ip,
        requestCount: record.count,
        threshold: RATE_LIMIT_THRESHOLD,
      }
    ).catch(() => {}); // Don't block on logging

    return { 
      allowed: false, 
      reason: `Rate limit exceeded: ${record.count} requests per minute` 
    };
  }

  return { allowed: true };
}

/**
 * Detect suspicious activity patterns
 */
export function detectSuspiciousActivity(
  ip: string,
  path: string,
  userAgent?: string
): void {
  // Check for common attack patterns
  const suspiciousPatterns = [
    /\.\./, // Path traversal
    /<script/i, // XSS attempts
    /union.*select/i, // SQL injection
    /eval\(/i, // Code injection
    /\.env/, // Environment file access
    /wp-admin/, // WordPress admin (not applicable but common target)
    /phpmyadmin/, // phpMyAdmin access
  ];

  const isSuspicious = suspiciousPatterns.some(pattern => 
    pattern.test(path) || (userAgent && pattern.test(userAgent))
  );

  if (isSuspicious) {
    const record = suspiciousIPs.get(ip) || { count: 0, lastSeen: new Date() };
    record.count++;
    record.lastSeen = new Date();
    suspiciousIPs.set(ip, record);

    // Track in Prometheus
    const threatType = record.count > 5 ? 'critical' : record.count > 2 ? 'high' : 'medium';
    trackSuspiciousActivity(threatType, ip);

    serverLogger.threatDetected(
      `Suspicious activity detected - ${path}`,
      threatType,
      {
        ip,
        path,
        userAgent,
        suspiciousCount: record.count,
      }
    ).catch(() => {});
  }
}

/**
 * Monitor database connection health
 * Also tracks metrics in Prometheus
 */
export async function monitorDatabaseHealth(): Promise<void> {
  const startTime = Date.now();
  let isHealthy = false;
  
  try {
    const { db } = await connectToDatabase();
    await db.admin().ping();
    const responseTime = Date.now() - startTime;
    isHealthy = true;

    // Track database query in Prometheus
    trackDatabaseQuery('ping', 'admin', responseTime, 'success');

    // Update health status
    healthStatus.set({ service: 'database', component: 'connection' }, 1);
    healthCheckDuration.observe({ service: 'database', component: 'connection' }, responseTime / 1000);

    if (responseTime > 1000) {
      await serverLogger.serverHealth(
        `Database response time high: ${responseTime}ms`,
        'degraded',
        { responseTime }
      );
    } else {
      await serverLogger.serverHealth(
        'Database connection healthy',
        'healthy',
        { responseTime }
      );
    }
  } catch (error: any) {
    const responseTime = Date.now() - startTime;
    
    // Track failed database query
    trackDatabaseQuery('ping', 'admin', responseTime, 'error');
    
    // Update health status to unhealthy
    healthStatus.set({ service: 'database', component: 'connection' }, 0);
    healthCheckDuration.observe({ service: 'database', component: 'connection' }, responseTime / 1000);

    await serverLogger.serverHealth(
      'Database connection failed',
      'unhealthy',
      {
        error: error instanceof Error ? error.message : String(error),
      }
    );
  }
}

/**
 * Log server startup
 */
export async function logServerStartup(): Promise<void> {
  await serverLogger.serverHealth(
    'Server starting up',
    'starting',
    {
      nodeVersion: process.version,
      platform: process.platform,
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    }
  );
}

/**
 * Log server shutdown
 */
export async function logServerShutdown(): Promise<void> {
  await serverLogger.serverHealth(
    'Server shutting down',
    'stopping',
    {
      timestamp: new Date().toISOString(),
    }
  );
}

/**
 * Periodic health check (call this every 5 minutes)
 * Also updates Prometheus health metrics
 */
export async function performPeriodicHealthCheck(): Promise<void> {
  const startTime = Date.now();
  
  try {
    // Check database
    await monitorDatabaseHealth();

    // Check memory usage
    const memoryUsage = process.memoryUsage();
    const memoryUsageMB = {
      rss: Math.round(memoryUsage.rss / 1024 / 1024),
      heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
      heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      external: Math.round(memoryUsage.external / 1024 / 1024),
    };

    // Update memory health status in Prometheus
    const heapUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
    const memoryHealthy = heapUsagePercent < 80;
    healthStatus.set({ service: 'system', component: 'memory' }, memoryHealthy ? 1 : 0);

    // Log if memory usage is high (> 80% of heap)
    if (heapUsagePercent > 80) {
      await serverLogger.systemMetrics(
        'High memory usage',
        heapUsagePercent,
        '%',
        memoryUsageMB
      );
    }

    // Track overall system health
    const overallHealthDuration = Date.now() - startTime;
    healthCheckDuration.observe({ service: 'system', component: 'overall' }, overallHealthDuration / 1000);
    healthStatus.set({ service: 'system', component: 'overall' }, 1);

    // Log CPU usage if available (Node.js doesn't provide this directly)
    // You'd need to use a library like 'os' module or 'pidusage' for this

  } catch (error: any) {
    // Mark system as unhealthy
    healthStatus.set({ service: 'system', component: 'overall' }, 0);
    
    const overallHealthDuration = Date.now() - startTime;
    healthCheckDuration.observe({ service: 'system', component: 'overall' }, overallHealthDuration / 1000);

    await serverLogger.error(
      'Periodic health check failed',
      error,
      {}
    );
  }
}

