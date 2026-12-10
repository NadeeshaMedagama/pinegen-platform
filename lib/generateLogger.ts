/**
 * Client-side logger for generate page
 * Sends logs to server-side API which writes to files and terminal
 * NO console.log usage - all logs go to server
 */

type LogLevel = "info" | "warn" | "error" | "debug";

interface LogContext {
  [key: string]: any;
}

class GenerateLogger {
  private requestId: string | null = null;
  private sessionStartTime: number = Date.now();
  private logQueue: Array<{ level: LogLevel; message: string; context: LogContext }> = [];
  private isProcessingQueue = false;
  private maxQueueSize = 100;

  /**
   * Set request ID for tracking a specific generation request
   */
  setRequestId(requestId: string) {
    this.requestId = requestId;
  }

  /**
   * Clear request ID
   */
  clearRequestId() {
    this.requestId = null;
  }

  /**
   * Send log to server
   */
  private async sendLog(
    level: LogLevel,
    message: string,
    context: LogContext = {}
  ): Promise<void> {
    try {
      // Add request ID and session info to context
      const enhancedContext: LogContext = {
        ...context,
        requestId: this.requestId,
        sessionDuration: Date.now() - this.sessionStartTime,
        timestamp: new Date().toISOString(),
      };

      // Send to server API
      await fetch("/api/generate-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level,
          message,
          context: enhancedContext,
          category: "generate-page",
        }),
      });
    } catch (error) {
      // If sending fails, add to queue (but don't use console.log)
      if (this.logQueue.length < this.maxQueueSize) {
        this.logQueue.push({ level, message, context });
      }
      // Try to process queue in background
      this.processQueue();
    }
  }

  /**
   * Process queued logs
   */
  private async processQueue() {
    if (this.isProcessingQueue || this.logQueue.length === 0) return;
    this.isProcessingQueue = true;

    try {
      while (this.logQueue.length > 0) {
        const log = this.logQueue.shift();
        if (log) {
          await this.sendLog(log.level, log.message, log.context);
          // Small delay to avoid overwhelming server
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
    } catch (error) {
      // Silently fail - we don't want to break the app
    } finally {
      this.isProcessingQueue = false;
    }
  }

  /**
   * Log info message
   */
  async info(message: string, context?: LogContext): Promise<void> {
    await this.sendLog("info", message, context);
  }

  /**
   * Log warning message
   */
  async warn(message: string, context?: LogContext): Promise<void> {
    await this.sendLog("warn", message, context);
  }

  /**
   * Log error message
   */
  async error(message: string, error?: Error | unknown, context?: LogContext): Promise<void> {
    const errorContext: LogContext = {
      ...context,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      errorName: error instanceof Error ? error.name : typeof error,
    };
    await this.sendLog("error", message, errorContext);
  }

  /**
   * Log debug message (only in development)
   */
  async debug(message: string, context?: LogContext): Promise<void> {
    if (process.env.NODE_ENV === "development") {
      await this.sendLog("debug", message, context);
    }
  }

  /**
   * Log generation request start
   */
  async generationStart(
    prompt: string,
    promptType: string,
    userEmail: string | null,
    creditUsage: { used: number; total: number }
  ): Promise<void> {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.setRequestId(requestId);
    await this.info("Generation request started", {
      requestId,
      promptLength: prompt.length,
      promptPreview: prompt.substring(0, 100),
      promptType,
      userEmail: userEmail || "anonymous",
      creditUsage,
      step: "generation_start",
    });
  }

  /**
   * Log generation request end
   */
  async generationEnd(
    success: boolean,
    duration: number,
    responseType?: string,
    hasCode?: boolean,
    hasExplanation?: boolean,
    hasChart?: boolean
  ): Promise<void> {
    await this.info("Generation request completed", {
      requestId: this.requestId,
      success,
      duration,
      responseType,
      hasCode,
      hasExplanation,
      hasChart,
      step: "generation_end",
    });
    this.clearRequestId();
  }

  /**
   * Log credit check
   */
  async creditCheck(
    requestType: string,
    creditCost: number,
    currentCredits: number,
    totalCredits: number,
    result: "allowed" | "blocked" | "insufficient"
  ): Promise<void> {
    await this.info("Credit check performed", {
      requestId: this.requestId,
      requestType,
      creditCost,
      currentCredits,
      totalCredits,
      result,
      step: "credit_check",
    });
  }

  /**
   * Log stream event
   */
  async streamEvent(
    eventType: string,
    data?: any,
    stage?: string,
    phase?: string
  ): Promise<void> {
    await this.debug("Stream event received", {
      requestId: this.requestId,
      eventType,
      stage,
      phase,
      dataPreview: data ? JSON.stringify(data).substring(0, 200) : undefined,
      step: "stream_event",
    });
  }

  /**
   * Log backend API call
   */
  async backendCall(
    endpoint: string,
    method: string,
    duration: number,
    status: number,
    success: boolean
  ): Promise<void> {
    await this.info("Backend API call completed", {
      requestId: this.requestId,
      endpoint,
      method,
      duration,
      status,
      success,
      step: "backend_call",
    });
  }

  /**
   * Log type mismatch detection
   */
  async typeMismatch(
    userSelectedType: string,
    systemDetectedType: string,
    autoResend: boolean
  ): Promise<void> {
    await this.warn("Type mismatch detected", {
      requestId: this.requestId,
      userSelectedType,
      systemDetectedType,
      autoResend,
      step: "type_mismatch",
    });
  }

  /**
   * Log server status change
   */
  async serverStatus(status: "busy" | "available" | "error", details?: string): Promise<void> {
    await this.warn("Server status changed", {
      requestId: this.requestId,
      status,
      details,
      step: "server_status",
    });
  }
}

// Export singleton instance
export const generateLogger = new GenerateLogger();
export default generateLogger;

