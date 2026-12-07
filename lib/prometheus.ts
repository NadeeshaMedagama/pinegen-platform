/**
 * Prometheus Metrics Registry
 *
 * This module sets up Prometheus metrics collection for the application.
 * It includes default system metrics and custom application metrics.
 */

import {
  Registry,
  Counter,
  Histogram,
  Gauge,
  collectDefaultMetrics,
  Metric,
} from "prom-client";

// Create a metrics registry
export const register = new Registry();

// Collect default metrics (CPU, memory, event loop, etc.)
// These are collected every 10 seconds by default
collectDefaultMetrics({
  register,
  prefix: "nodejs_",
  gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5],
});

// ============================================================================
// HTTP REQUEST METRICS
// ============================================================================

/**
 * HTTP Request Duration Histogram
 * Tracks the duration of HTTP requests in seconds
 */
export const httpRequestDuration = new Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code", "status_class"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

/**
 * HTTP Request Total Counter
 * Tracks the total number of HTTP requests
 */
export const httpRequestTotal = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code", "status_class"],
  registers: [register],
});

/**
 * HTTP Request Size Histogram
 * Tracks the size of HTTP request bodies
 */
export const httpRequestSize = new Histogram({
  name: "http_request_size_bytes",
  help: "Size of HTTP request bodies in bytes",
  labelNames: ["method", "route"],
  buckets: [100, 500, 1000, 5000, 10000, 50000, 100000, 500000],
  registers: [register],
});

/**
 * HTTP Response Size Histogram
 * Tracks the size of HTTP response bodies
 */
export const httpResponseSize = new Histogram({
  name: "http_response_size_bytes",
  help: "Size of HTTP response bodies in bytes",
  labelNames: ["method", "route", "status_code"],
  buckets: [100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000],
  registers: [register],
});

// ============================================================================
// DATABASE METRICS
// ============================================================================

/**
 * Database Query Duration Histogram
 * Tracks the duration of database queries
 */
export const databaseQueryDuration = new Histogram({
  name: "database_query_duration_seconds",
  help: "Duration of database queries in seconds",
  labelNames: ["operation", "collection", "status"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

/**
 * Database Query Total Counter
 * Tracks the total number of database queries
 */
export const databaseQueryTotal = new Counter({
  name: "database_queries_total",
  help: "Total number of database queries",
  labelNames: ["operation", "collection", "status"],
  registers: [register],
});

/**
 * Database Connection Pool Gauge
 * Tracks the number of active database connections
 */
export const databaseConnections = new Gauge({
  name: "database_connections_active",
  help: "Number of active database connections",
  labelNames: ["state"],
  registers: [register],
});

// ============================================================================
// APPLICATION METRICS
// ============================================================================

/**
 * Active Connections Gauge
 * Tracks the number of active connections (WebSocket, HTTP, etc.)
 */
export const activeConnections = new Gauge({
  name: "active_connections",
  help: "Number of active connections",
  labelNames: ["type"],
  registers: [register],
});

/**
 * API Endpoint Errors Counter
 * Tracks errors by endpoint
 */
export const apiErrors = new Counter({
  name: "api_errors_total",
  help: "Total number of API errors",
  labelNames: ["endpoint", "error_type", "status_code"],
  registers: [register],
});

/**
 * Rate Limit Hits Counter
 * Tracks rate limit violations
 */
export const rateLimitHits = new Counter({
  name: "rate_limit_hits_total",
  help: "Total number of rate limit violations",
  labelNames: ["ip", "endpoint"],
  registers: [register],
});

/**
 * Suspicious Activity Counter
 * Tracks detected suspicious activity
 */
export const suspiciousActivity = new Counter({
  name: "suspicious_activity_total",
  help: "Total number of suspicious activity detections",
  labelNames: ["type", "ip"],
  registers: [register],
});

// ============================================================================
// BUSINESS METRICS
// ============================================================================

/**
 * AI Generation Requests Counter
 * Tracks AI generation requests
 */
export const aiGenerationRequests = new Counter({
  name: "ai_generation_requests_total",
  help: "Total number of AI generation requests",
  labelNames: ["type", "status"],
  registers: [register],
});

/**
 * AI Generation Duration Histogram
 * Tracks the duration of AI generation requests
 */
export const aiGenerationDuration = new Histogram({
  name: "ai_generation_duration_seconds",
  help: "Duration of AI generation requests in seconds",
  labelNames: ["type"],
  buckets: [1, 2, 5, 10, 20, 30, 60, 120, 300],
  registers: [register],
});

/**
 * User Authentication Counter
 * Tracks authentication events
 */
export const authEvents = new Counter({
  name: "auth_events_total",
  help: "Total number of authentication events",
  labelNames: ["event_type", "status"],
  registers: [register],
});

/**
 * Payment Events Counter
 * Tracks payment-related events
 */
export const paymentEvents = new Counter({
  name: "payment_events_total",
  help: "Total number of payment events",
  labelNames: ["event_type", "status", "provider"],
  registers: [register],
});

// ============================================================================
// HEALTH METRICS
// ============================================================================

/**
 * Health Check Status Gauge
 * Tracks the health status of various services
 */
export const healthStatus = new Gauge({
  name: "health_status",
  help: "Health status of services (1 = healthy, 0 = unhealthy)",
  labelNames: ["service", "component"],
  registers: [register],
});

/**
 * Health Check Duration Histogram
 * Tracks the duration of health checks
 */
export const healthCheckDuration = new Histogram({
  name: "health_check_duration_seconds",
  help: "Duration of health checks in seconds",
  labelNames: ["service", "component"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

// ============================================================================
// CACHE METRICS
// ============================================================================

/**
 * Cache Hits Counter
 * Tracks cache hit events
 */
export const cacheHits = new Counter({
  name: "cache_hits_total",
  help: "Total number of cache hits",
  labelNames: ["cache_type", "key_pattern"],
  registers: [register],
});

/**
 * Cache Misses Counter
 * Tracks cache miss events
 */
export const cacheMisses = new Counter({
  name: "cache_misses_total",
  help: "Total number of cache misses",
  labelNames: ["cache_type", "key_pattern"],
  registers: [register],
});

/**
 * Cache Size Gauge
 * Tracks current cache size
 */
export const cacheSize = new Gauge({
  name: "cache_size_bytes",
  help: "Current cache size in bytes",
  labelNames: ["cache_type"],
  registers: [register],
});

/**
 * Cache Evictions Counter
 * Tracks cache eviction events
 */
export const cacheEvictions = new Counter({
  name: "cache_evictions_total",
  help: "Total number of cache evictions",
  labelNames: ["cache_type", "reason"],
  registers: [register],
});

/**
 * Cache Operation Duration Histogram
 * Tracks cache operation duration
 */
export const cacheOperationDuration = new Histogram({
  name: "cache_operation_duration_seconds",
  help: "Duration of cache operations in seconds",
  labelNames: ["cache_type", "operation"],
  buckets: [0.0001, 0.0005, 0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
  registers: [register],
});

// ============================================================================
// WEBSOCKET METRICS
// ============================================================================

/**
 * WebSocket Connections Gauge
 * Tracks active WebSocket connections
 */
export const websocketConnections = new Gauge({
  name: "websocket_connections_active",
  help: "Number of active WebSocket connections",
  labelNames: ["namespace", "status"],
  registers: [register],
});

/**
 * WebSocket Messages Counter
 * Tracks WebSocket messages sent/received
 */
export const websocketMessages = new Counter({
  name: "websocket_messages_total",
  help: "Total number of WebSocket messages",
  labelNames: ["namespace", "direction", "message_type"],
  registers: [register],
});

/**
 * WebSocket Message Size Histogram
 * Tracks WebSocket message sizes
 */
export const websocketMessageSize = new Histogram({
  name: "websocket_message_size_bytes",
  help: "Size of WebSocket messages in bytes",
  labelNames: ["namespace", "direction"],
  buckets: [100, 500, 1000, 5000, 10000, 50000, 100000, 500000],
  registers: [register],
});

/**
 * WebSocket Errors Counter
 * Tracks WebSocket errors
 */
export const websocketErrors = new Counter({
  name: "websocket_errors_total",
  help: "Total number of WebSocket errors",
  labelNames: ["namespace", "error_type"],
  registers: [register],
});

/**
 * WebSocket Connection Duration Histogram
 * Tracks WebSocket connection duration
 */
export const websocketConnectionDuration = new Histogram({
  name: "websocket_connection_duration_seconds",
  help: "Duration of WebSocket connections in seconds",
  labelNames: ["namespace"],
  buckets: [1, 5, 10, 30, 60, 300, 600, 1800, 3600, 86400],
  registers: [register],
});

// ============================================================================
// QUEUE/JOB METRICS
// ============================================================================

/**
 * Queue Depth Gauge
 * Tracks current queue depth
 */
export const queueDepth = new Gauge({
  name: "queue_depth",
  help: "Current number of items in queue",
  labelNames: ["queue_name", "priority"],
  registers: [register],
});

/**
 * Queue Processing Duration Histogram
 * Tracks job processing duration
 */
export const queueProcessingDuration = new Histogram({
  name: "queue_processing_duration_seconds",
  help: "Duration of queue job processing in seconds",
  labelNames: ["queue_name", "job_type", "status"],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60, 300, 600],
  registers: [register],
});

/**
 * Queue Jobs Processed Counter
 * Tracks processed jobs
 */
export const queueJobsProcessed = new Counter({
  name: "queue_jobs_processed_total",
  help: "Total number of processed queue jobs",
  labelNames: ["queue_name", "job_type", "status"],
  registers: [register],
});

/**
 * Queue Jobs Failed Counter
 * Tracks failed jobs
 */
export const queueJobsFailed = new Counter({
  name: "queue_jobs_failed_total",
  help: "Total number of failed queue jobs",
  labelNames: ["queue_name", "job_type", "error_type"],
  registers: [register],
});

/**
 * Queue Jobs Retried Counter
 * Tracks retried jobs
 */
export const queueJobsRetried = new Counter({
  name: "queue_jobs_retried_total",
  help: "Total number of retried queue jobs",
  labelNames: ["queue_name", "job_type", "retry_count"],
  registers: [register],
});

// ============================================================================
// EXTERNAL API METRICS
// ============================================================================

/**
 * External API Request Duration Histogram
 * Tracks external API call duration
 */
export const externalApiDuration = new Histogram({
  name: "external_api_request_duration_seconds",
  help: "Duration of external API requests in seconds",
  labelNames: ["service", "endpoint", "status_code"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30],
  registers: [register],
});

/**
 * External API Requests Counter
 * Tracks external API requests
 */
export const externalApiRequests = new Counter({
  name: "external_api_requests_total",
  help: "Total number of external API requests",
  labelNames: ["service", "endpoint", "status_code"],
  registers: [register],
});

/**
 * External API Errors Counter
 * Tracks external API errors
 */
export const externalApiErrors = new Counter({
  name: "external_api_errors_total",
  help: "Total number of external API errors",
  labelNames: ["service", "endpoint", "error_type"],
  registers: [register],
});

/**
 * External API Rate Limit Hits Counter
 * Tracks external API rate limit hits
 */
export const externalApiRateLimitHits = new Counter({
  name: "external_api_rate_limit_hits_total",
  help: "Total number of external API rate limit hits",
  labelNames: ["service", "endpoint"],
  registers: [register],
});

// ============================================================================
// ADVANCED DATABASE METRICS
// ============================================================================

/**
 * Database Transaction Duration Histogram
 * Tracks database transaction duration
 */
export const databaseTransactionDuration = new Histogram({
  name: "database_transaction_duration_seconds",
  help: "Duration of database transactions in seconds",
  labelNames: ["operation", "status"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [register],
});

/**
 * Database Slow Queries Counter
 * Tracks slow database queries
 */
export const databaseSlowQueries = new Counter({
  name: "database_slow_queries_total",
  help: "Total number of slow database queries",
  labelNames: ["operation", "collection", "threshold_seconds"],
  registers: [register],
});

/**
 * Database Connection Pool Metrics
 * Tracks connection pool statistics
 */
export const databaseConnectionPoolSize = new Gauge({
  name: "database_connection_pool_size",
  help: "Database connection pool size",
  labelNames: ["state"],
  registers: [register],
});

/**
 * Database Lock Wait Duration Histogram
 * Tracks database lock wait times
 */
export const databaseLockWaitDuration = new Histogram({
  name: "database_lock_wait_duration_seconds",
  help: "Duration of database lock waits in seconds",
  labelNames: ["lock_type", "collection"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

// ============================================================================
// PERFORMANCE METRICS
// ============================================================================

/**
 * Request Queue Depth Gauge
 * Tracks pending requests in queue
 */
export const requestQueueDepth = new Gauge({
  name: "request_queue_depth",
  help: "Number of pending requests in queue",
  labelNames: ["priority"],
  registers: [register],
});

/**
 * Request Throughput Gauge
 * Tracks requests per second
 */
export const requestThroughput = new Gauge({
  name: "request_throughput_per_second",
  help: "Requests processed per second",
  labelNames: ["method", "route"],
  registers: [register],
});

/**
 * Response Time Percentiles
 * Tracks response time percentiles (calculated from histogram)
 * Note: This is derived from httpRequestDuration histogram
 */

// ============================================================================
// USER SESSION METRICS
// ============================================================================

/**
 * Active User Sessions Gauge
 * Tracks active user sessions
 */
export const activeUserSessions = new Gauge({
  name: "user_sessions_active",
  help: "Number of active user sessions",
  labelNames: ["user_type", "device_type"],
  registers: [register],
});

/**
 * User Session Duration Histogram
 * Tracks user session duration
 */
export const userSessionDuration = new Histogram({
  name: "user_session_duration_seconds",
  help: "Duration of user sessions in seconds",
  labelNames: ["user_type"],
  buckets: [60, 300, 600, 1800, 3600, 7200, 14400, 28800, 86400],
  registers: [register],
});

/**
 * User Actions Counter
 * Tracks user actions/events
 */
export const userActions = new Counter({
  name: "user_actions_total",
  help: "Total number of user actions",
  labelNames: ["action_type", "user_type"],
  registers: [register],
});

/**
 * User Page Views Counter
 * Tracks page views
 */
export const userPageViews = new Counter({
  name: "user_page_views_total",
  help: "Total number of page views",
  labelNames: ["page", "user_type"],
  registers: [register],
});

// ============================================================================
// FEATURE USAGE METRICS
// ============================================================================

/**
 * Feature Usage Counter
 * Tracks feature usage
 */
export const featureUsage = new Counter({
  name: "feature_usage_total",
  help: "Total number of feature usage events",
  labelNames: ["feature_name", "user_type"],
  registers: [register],
});

/**
 * Feature Usage Duration Histogram
 * Tracks feature usage duration
 */
export const featureUsageDuration = new Histogram({
  name: "feature_usage_duration_seconds",
  help: "Duration of feature usage in seconds",
  labelNames: ["feature_name"],
  buckets: [1, 5, 10, 30, 60, 300, 600, 1800],
  registers: [register],
});

// ============================================================================
// CONVERSION FUNNEL METRICS
// ============================================================================

/**
 * Conversion Funnel Steps Counter
 * Tracks conversion funnel progression
 */
export const conversionFunnelSteps = new Counter({
  name: "conversion_funnel_steps_total",
  help: "Total number of conversion funnel step completions",
  labelNames: ["funnel_name", "step_name", "status"],
  registers: [register],
});

/**
 * Conversion Rate Gauge
 * Tracks conversion rates
 */
export const conversionRate = new Gauge({
  name: "conversion_rate",
  help: "Conversion rate percentage",
  labelNames: ["funnel_name", "step_name"],
  registers: [register],
});

// ============================================================================
// ADVANCED AI METRICS
// ============================================================================

/**
 * AI Generation Tokens Counter
 * Tracks AI token usage
 */
export const aiGenerationTokens = new Counter({
  name: "ai_generation_tokens_total",
  help: "Total number of AI tokens used",
  labelNames: ["type", "token_type"],
  registers: [register],
});

/**
 * AI Generation Cost Counter
 * Tracks AI generation costs
 */
export const aiGenerationCost = new Counter({
  name: "ai_generation_cost_total",
  help: "Total cost of AI generation",
  labelNames: ["type", "currency"],
  registers: [register],
});

/**
 * AI Generation Quality Score Histogram
 * Tracks AI generation quality scores
 */
export const aiGenerationQualityScore = new Histogram({
  name: "ai_generation_quality_score",
  help: "AI generation quality score (0-100)",
  labelNames: ["type"],
  buckets: [0, 20, 40, 60, 70, 80, 90, 95, 100],
  registers: [register],
});

/**
 * AI Model Usage Counter
 * Tracks which AI models are used
 */
export const aiModelUsage = new Counter({
  name: "ai_model_usage_total",
  help: "Total number of AI model usage events",
  labelNames: ["model_name", "type"],
  registers: [register],
});

/**
 * AI Generation Retries Counter
 * Tracks AI generation retries
 */
export const aiGenerationRetries = new Counter({
  name: "ai_generation_retries_total",
  help: "Total number of AI generation retries",
  labelNames: ["type", "reason"],
  registers: [register],
});

// ============================================================================
// ADVANCED PAYMENT METRICS
// ============================================================================

/**
 * Payment Amount Histogram
 * Tracks payment amounts
 */
export const paymentAmount = new Histogram({
  name: "payment_amount",
  help: "Payment amount",
  labelNames: ["currency", "provider", "status"],
  buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
  registers: [register],
});

/**
 * Payment Processing Duration Histogram
 * Tracks payment processing time
 */
export const paymentProcessingDuration = new Histogram({
  name: "payment_processing_duration_seconds",
  help: "Duration of payment processing in seconds",
  labelNames: ["provider", "payment_method"],
  buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60],
  registers: [register],
});

/**
 * Payment Refunds Counter
 * Tracks payment refunds
 */
export const paymentRefunds = new Counter({
  name: "payment_refunds_total",
  help: "Total number of payment refunds",
  labelNames: ["provider", "reason"],
  registers: [register],
});

/**
 * Payment Chargebacks Counter
 * Tracks payment chargebacks
 */
export const paymentChargebacks = new Counter({
  name: "payment_chargebacks_total",
  help: "Total number of payment chargebacks",
  labelNames: ["provider"],
  registers: [register],
});

// ============================================================================
// RESOURCE UTILIZATION METRICS
// ============================================================================

/**
 * CPU Usage Gauge
 * Tracks CPU usage percentage
 */
export const cpuUsage = new Gauge({
  name: "cpu_usage_percent",
  help: "CPU usage percentage",
  labelNames: ["core"],
  registers: [register],
});

/**
 * Memory Usage Gauge
 * Tracks memory usage
 */
export const memoryUsage = new Gauge({
  name: "memory_usage_bytes",
  help: "Memory usage in bytes",
  labelNames: ["type"],
  registers: [register],
});

/**
 * Disk Usage Gauge
 * Tracks disk usage
 */
export const diskUsage = new Gauge({
  name: "disk_usage_bytes",
  help: "Disk usage in bytes",
  labelNames: ["mount_point", "type"],
  registers: [register],
});

/**
 * Network I/O Counter
 * Tracks network I/O
 */
export const networkIO = new Counter({
  name: "network_io_bytes_total",
  help: "Total network I/O in bytes",
  labelNames: ["interface", "direction"],
  registers: [register],
});

// ============================================================================
// REAL-TIME ACTIVITY METRICS
// ============================================================================

/**
 * Active Users Gauge
 * Tracks currently active users
 */
export const activeUsers = new Gauge({
  name: "active_users",
  help: "Number of currently active users",
  labelNames: ["time_window"],
  registers: [register],
});

/**
 * Concurrent Operations Gauge
 * Tracks concurrent operations
 */
export const concurrentOperations = new Gauge({
  name: "concurrent_operations",
  help: "Number of concurrent operations",
  labelNames: ["operation_type"],
  registers: [register],
});

/**
 * Real-time Events Counter
 * Tracks real-time events
 */
export const realtimeEvents = new Counter({
  name: "realtime_events_total",
  help: "Total number of real-time events",
  labelNames: ["event_type", "channel"],
  registers: [register],
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get status class from HTTP status code
 */
export function getStatusClass(statusCode: number): string {
  if (statusCode >= 200 && statusCode < 300) return "2xx";
  if (statusCode >= 300 && statusCode < 400) return "3xx";
  if (statusCode >= 400 && statusCode < 500) return "4xx";
  if (statusCode >= 500) return "5xx";
  return "unknown";
}

/**
 * Normalize route path for metrics (remove IDs, etc.)
 */
export function normalizeRoute(route: string): string {
  // Remove query parameters
  const path = route.split("?")[0];

  // Replace common ID patterns with placeholders
  return path
    .replace(/\/[0-9a-f]{24}/gi, "/:id") // MongoDB ObjectIds
    .replace(/\/[0-9]+/g, "/:id") // Numeric IDs
    .replace(/\/[a-z0-9-]+$/i, (match) => {
      // Check if it looks like an ID (UUID, etc.)
      if (
        match.match(
          /^\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        )
      ) {
        return "/:id";
      }
      return match;
    });
}

/**
 * Track HTTP request metrics
 */
export function trackHttpRequest(
  method: string,
  route: string,
  statusCode: number,
  duration: number,
  requestSize?: number,
  responseSize?: number
): void {
  const normalizedRoute = normalizeRoute(route);
  const statusClass = getStatusClass(statusCode);

  // Track duration
  httpRequestDuration.observe(
    {
      method,
      route: normalizedRoute,
      status_code: statusCode.toString(),
      status_class: statusClass,
    },
    duration / 1000
  );

  // Track total requests
  httpRequestTotal.inc({
    method,
    route: normalizedRoute,
    status_code: statusCode.toString(),
    status_class: statusClass,
  });

  // Track request size if provided
  if (requestSize !== undefined) {
    httpRequestSize.observe({ method, route: normalizedRoute }, requestSize);
  }

  // Track response size if provided
  if (responseSize !== undefined) {
    httpResponseSize.observe(
      { method, route: normalizedRoute, status_code: statusCode.toString() },
      responseSize
    );
  }
}

/**
 * Track database query metrics
 */
export function trackDatabaseQuery(
  operation: string,
  collection: string,
  duration: number,
  status: "success" | "error" = "success"
): void {
  databaseQueryDuration.observe(
    { operation, collection, status },
    duration / 1000
  );

  databaseQueryTotal.inc({ operation, collection, status });
}

/**
 * Track API error
 */
export function trackApiError(
  endpoint: string,
  errorType: string,
  statusCode: number
): void {
  apiErrors.inc({
    endpoint: normalizeRoute(endpoint),
    error_type: errorType,
    status_code: statusCode.toString(),
  });
}

/**
 * Track rate limit hit
 */
export function trackRateLimit(ip: string, endpoint: string): void {
  rateLimitHits.inc({
    ip,
    endpoint: normalizeRoute(endpoint),
  });
}

/**
 * Track suspicious activity
 */
export function trackSuspiciousActivity(type: string, ip: string): void {
  suspiciousActivity.inc({ type, ip });
}

// ============================================================================
// ADVANCED METRICS HELPER FUNCTIONS
// ============================================================================

/**
 * Track cache operation
 */
export function trackCacheOperation(
  cacheType: string,
  operation: string,
  duration: number,
  hit: boolean,
  keyPattern?: string
): void {
  const pattern = keyPattern || "unknown";

  cacheOperationDuration.observe(
    { cache_type: cacheType, operation },
    duration / 1000
  );

  if (hit) {
    cacheHits.inc({ cache_type: cacheType, key_pattern: pattern });
  } else {
    cacheMisses.inc({ cache_type: cacheType, key_pattern: pattern });
  }
}

/**
 * Track WebSocket connection
 */
export function trackWebSocketConnection(
  namespace: string,
  status: "connected" | "disconnected"
): void {
  websocketConnections.set(
    { namespace, status },
    status === "connected" ? 1 : 0
  );
}

/**
 * Track WebSocket message
 */
export function trackWebSocketMessage(
  namespace: string,
  direction: "inbound" | "outbound",
  messageType: string,
  size: number
): void {
  websocketMessages.inc({
    namespace,
    direction,
    message_type: messageType,
  });

  websocketMessageSize.observe({ namespace, direction }, size);
}

/**
 * Track WebSocket error
 */
export function trackWebSocketError(
  namespace: string,
  errorType: string
): void {
  websocketErrors.inc({ namespace, error_type: errorType });
}

/**
 * Track queue job
 */
export function trackQueueJob(
  queueName: string,
  jobType: string,
  duration: number,
  status: "success" | "failed",
  errorType?: string
): void {
  queueProcessingDuration.observe(
    { queue_name: queueName, job_type: jobType, status },
    duration / 1000
  );

  queueJobsProcessed.inc({
    queue_name: queueName,
    job_type: jobType,
    status,
  });

  if (status === "failed" && errorType) {
    queueJobsFailed.inc({
      queue_name: queueName,
      job_type: jobType,
      error_type: errorType,
    });
  }
}

/**
 * Track external API call
 */
export function trackExternalApiCall(
  service: string,
  endpoint: string,
  duration: number,
  statusCode: number,
  errorType?: string
): void {
  externalApiDuration.observe(
    { service, endpoint, status_code: statusCode.toString() },
    duration / 1000
  );

  externalApiRequests.inc({
    service,
    endpoint,
    status_code: statusCode.toString(),
  });

  if (statusCode >= 400 || errorType) {
    externalApiErrors.inc({
      service,
      endpoint,
      error_type: errorType || "http_error",
    });
  }

  if (statusCode === 429) {
    externalApiRateLimitHits.inc({ service, endpoint });
  }
}

/**
 * Track database transaction
 */
export function trackDatabaseTransaction(
  operation: string,
  duration: number,
  status: "success" | "failed"
): void {
  databaseTransactionDuration.observe({ operation, status }, duration / 1000);
}

/**
 * Track slow database query
 */
export function trackSlowDatabaseQuery(
  operation: string,
  collection: string,
  thresholdSeconds: number
): void {
  databaseSlowQueries.inc({
    operation,
    collection,
    threshold_seconds: thresholdSeconds.toString(),
  });
}

/**
 * Track user session
 */
export function trackUserSession(
  userType: string,
  duration: number,
  deviceType?: string
): void {
  userSessionDuration.observe({ user_type: userType }, duration);

  if (deviceType) {
    activeUserSessions.inc({ user_type: userType, device_type: deviceType });
  }
}

/**
 * Track user action
 */
export function trackUserAction(actionType: string, userType: string): void {
  userActions.inc({ action_type: actionType, user_type: userType });
}

/**
 * Track page view
 */
export function trackPageView(page: string, userType: string): void {
  userPageViews.inc({ page, user_type: userType });
}

/**
 * Track feature usage
 */
export function trackFeatureUsage(
  featureName: string,
  userType: string,
  duration?: number
): void {
  featureUsage.inc({ feature_name: featureName, user_type: userType });

  if (duration !== undefined) {
    featureUsageDuration.observe({ feature_name: featureName }, duration);
  }
}

/**
 * Track conversion funnel step
 */
export function trackConversionFunnelStep(
  funnelName: string,
  stepName: string,
  status: "completed" | "abandoned"
): void {
  conversionFunnelSteps.inc({
    funnel_name: funnelName,
    step_name: stepName,
    status,
  });
}

/**
 * Track AI generation tokens
 */
export function trackAIGenerationTokens(
  type: string,
  tokenType: "input" | "output",
  count: number
): void {
  aiGenerationTokens.inc({ type, token_type: tokenType }, count);
}

/**
 * Track AI generation cost
 */
export function trackAIGenerationCost(
  type: string,
  cost: number,
  currency: string = "USD"
): void {
  aiGenerationCost.inc({ type, currency }, cost);
}

/**
 * Track AI generation quality
 */
export function trackAIGenerationQuality(
  type: string,
  qualityScore: number
): void {
  aiGenerationQualityScore.observe({ type }, qualityScore);
}

/**
 * Track AI model usage
 */
export function trackAIModelUsage(modelName: string, type: string): void {
  aiModelUsage.inc({ model_name: modelName, type });
}

/**
 * Track AI generation retry
 */
export function trackAIGenerationRetry(type: string, reason: string): void {
  aiGenerationRetries.inc({ type, reason });
}

/**
 * Track payment amount
 */
export function trackPaymentAmount(
  amount: number,
  currency: string,
  provider: string,
  status: string
): void {
  paymentAmount.observe({ currency, provider, status }, amount);
}

/**
 * Track payment processing
 */
export function trackPaymentProcessing(
  provider: string,
  paymentMethod: string,
  duration: number
): void {
  paymentProcessingDuration.observe(
    { provider, payment_method: paymentMethod },
    duration / 1000
  );
}

/**
 * Track payment refund
 */
export function trackPaymentRefund(provider: string, reason: string): void {
  paymentRefunds.inc({ provider, reason });
}

/**
 * Track payment chargeback
 */
export function trackPaymentChargeback(provider: string): void {
  paymentChargebacks.inc({ provider });
}

/**
 * Update resource utilization metrics
 */
export function updateResourceUtilization(
  cpuPercent: number,
  memoryBytes: number,
  memoryType: "heap" | "rss" | "external"
): void {
  cpuUsage.set({ core: "all" }, cpuPercent);
  memoryUsage.set({ type: memoryType }, memoryBytes);
}

/**
 * Track network I/O
 */
export function trackNetworkIO(
  interfaceName: string,
  direction: "inbound" | "outbound",
  bytes: number
): void {
  networkIO.inc({ interface: interfaceName, direction }, bytes);
}

/**
 * Update active users count
 */
export function updateActiveUsers(
  count: number,
  timeWindow: "1m" | "5m" | "15m" | "1h"
): void {
  activeUsers.set({ time_window: timeWindow }, count);
}

/**
 * Update concurrent operations
 */
export function updateConcurrentOperations(
  operationType: string,
  count: number
): void {
  concurrentOperations.set({ operation_type: operationType }, count);
}

/**
 * Track real-time event
 */
export function trackRealtimeEvent(eventType: string, channel: string): void {
  realtimeEvents.inc({ event_type: eventType, channel });
}

/**
 * Update queue depth
 */
export function updateQueueDepth(
  queueName: string,
  depth: number,
  priority?: string
): void {
  queueDepth.set(
    { queue_name: queueName, priority: priority || "normal" },
    depth
  );
}

/**
 * Update request queue depth
 */
export function updateRequestQueueDepth(
  depth: number,
  priority?: string
): void {
  requestQueueDepth.set({ priority: priority || "normal" }, depth);
}

/**
 * Update request throughput
 */
export function updateRequestThroughput(
  method: string,
  route: string,
  requestsPerSecond: number
): void {
  requestThroughput.set({ method, route }, requestsPerSecond);
}

/**
 * Update conversion rate
 */
export function updateConversionRate(
  funnelName: string,
  stepName: string,
  rate: number
): void {
  conversionRate.set({ funnel_name: funnelName, step_name: stepName }, rate);
}

/**
 * Update cache size
 */
export function updateCacheSize(cacheType: string, sizeBytes: number): void {
  cacheSize.set({ cache_type: cacheType }, sizeBytes);
}

/**
 * Track cache eviction
 */
export function trackCacheEviction(
  cacheType: string,
  reason: "size" | "ttl" | "manual"
): void {
  cacheEvictions.inc({ cache_type: cacheType, reason });
}

/**
 * Update database connection pool size
 */
export function updateDatabaseConnectionPoolSize(
  state: "active" | "idle" | "waiting",
  size: number
): void {
  databaseConnectionPoolSize.set({ state }, size);
}

/**
 * Track database lock wait
 */
export function trackDatabaseLockWait(
  lockType: string,
  collection: string,
  duration: number
): void {
  databaseLockWaitDuration.observe(
    { lock_type: lockType, collection },
    duration / 1000
  );
}

/**
 * Track queue job retry
 */
export function trackQueueJobRetry(
  queueName: string,
  jobType: string,
  retryCount: number
): void {
  queueJobsRetried.inc({
    queue_name: queueName,
    job_type: jobType,
    retry_count: retryCount.toString(),
  });
}

/**
 * Get all metrics as a string (for Prometheus scraping)
 */
export async function getMetrics(): Promise<string> {
  return register.metrics();
}

/**
 * Get metrics content type
 */
export function getMetricsContentType(): string {
  return register.contentType;
}
