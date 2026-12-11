"use client";

import React, {
  Component,
  ErrorInfo,
  ReactNode,
  useState,
  useEffect,
  useCallback,
} from "react";
import getConfig from "../utils/config";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary component to catch React rendering errors
 * Wraps components to prevent entire app crashes
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to console in development
    if (process.env.NODE_ENV === "development") {
      console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Send error to backend in production for monitoring
    if (process.env.NODE_ENV === "production") {
      this.reportErrorToBackend(error, errorInfo).catch((reportError) => {
        // Silently fail error reporting to prevent infinite loops
        if (process.env.NODE_ENV === "development") {
          console.warn("Failed to report error to backend:", reportError);
        }
      });
    }
  }

  private async reportErrorToBackend(
    error: Error,
    errorInfo: ErrorInfo
  ): Promise<void> {
    try {
      const apiUrl = getConfig().BACKEND_URL;

      await fetch(`${apiUrl}/error-log`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          error: {
            message: error.message,
            stack: error.stack,
            name: error.name,
          },
          errorInfo: {
            componentStack: errorInfo.componentStack,
          },
          timestamp: new Date().toISOString(),
          userAgent: typeof window !== "undefined" ? navigator.userAgent : "",
          url: typeof window !== "undefined" ? window.location.href : "",
        }),
      });
    } catch (reportError) {
      // Silently fail - don't throw to prevent infinite error loops
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8 bg-[#191919] text-white">
          <div className="max-w-md w-full bg-[#212121] rounded-[25px] p-6 border-[0.5px] border[#444343]/50">
            <h2 className="text-xl font-semibold mb-4 text-[#767EF6] text-center">
              Opps, Something went wrong
            </h2>
            <p className="text-gray-400 mb-4 text-center">
              Don't worry, our best minds are on it. You may retry or check back soon!
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.location.href = "/";
                  }
                }}
                className="px-4 py-2 bg-[#212121] border border-[#3541ED] text-white rounded-[25px] font-medium hover:opacity-90 transition-opacity"
              >
                Back to Home
              </button>
              <button
                onClick={this.handleReset}
                className="px-4 py-2 bg-[#3541ED] text-white rounded-[25px] font-medium hover:opacity-90 transition-opacity"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Hook to handle async errors that escape error boundaries
 * Use this in components that perform async operations
 */
export function useAsyncError() {
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Catch unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (process.env.NODE_ENV === "development") {
        console.error("Unhandled promise rejection:", event.reason);
      }

      const error =
        event.reason instanceof Error
          ? event.reason
          : new Error(String(event.reason));

      setError(error);

      // Report to backend in production
      if (process.env.NODE_ENV === "production") {
        reportAsyncError(error, "unhandledrejection").catch(() => {
          // Silently fail
        });
      }

      event.preventDefault();
    };

    // Catch general errors
    const handleError = (event: ErrorEvent) => {
      if (process.env.NODE_ENV === "development") {
        console.error("Unhandled error:", event.error);
      }

      const error =
        event.error instanceof Error ? event.error : new Error(event.message);

      setError(error);

      // Report to backend in production
      if (process.env.NODE_ENV === "production") {
        reportAsyncError(error, "error").catch(() => {
          // Silently fail
        });
      }
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);

    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
      window.removeEventListener("error", handleError);
    };
  }, []);

  const resetError = useCallback(() => {
    setError(null);
  }, []);

  return { error, resetError };
}

/**
 * Report async errors to backend (production only)
 */
async function reportAsyncError(
  error: Error,
  errorType: "unhandledrejection" | "error"
): Promise<void> {
  try {
    const apiUrl = getConfig().BACKEND_URL;

    await fetch(`${apiUrl}/error-log`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        error: {
          message: error.message,
          stack: error.stack,
          name: error.name,
        },
        errorType,
        timestamp: new Date().toISOString(),
        userAgent: typeof window !== "undefined" ? navigator.userAgent : "",
        url: typeof window !== "undefined" ? window.location.href : "",
      }),
    });
  } catch {
    // Silently fail - don't throw to prevent infinite error loops
  }
}
