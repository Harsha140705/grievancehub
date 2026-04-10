// Global error handling utilities

interface ErrorInfo {
  message: string;
  stack?: string;
  componentStack?: string;
  timestamp: Date;
  userAgent: string;
  url: string;
}

class ErrorHandler {
  private static instance: ErrorHandler;
  private errorQueue: ErrorInfo[] = [];
  private maxQueueSize = 10;

  private constructor() {
    this.setupGlobalErrorHandlers();
  }

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  private setupGlobalErrorHandlers(): void {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError({
        message: `Unhandled Promise Rejection: ${event.reason}`,
        timestamp: new Date(),
        userAgent: navigator.userAgent,
        url: window.location.href
      });
      event.preventDefault();
    });

    // Handle JavaScript errors
    window.addEventListener('error', (event) => {
      this.handleError({
        message: event.message,
        stack: event.error?.stack,
        timestamp: new Date(),
        userAgent: navigator.userAgent,
        url: window.location.href
      });
    });

    // Handle React errors (if React is available)
    if (typeof window !== 'undefined' && (window as any).React) {
      const originalConsoleError = console.error;
      console.error = (...args) => {
        // Check if it's a React error
        const errorMessage = args.join(' ');
        if (errorMessage.includes('React') || errorMessage.includes('Error:')) {
          this.handleError({
            message: errorMessage,
            timestamp: new Date(),
            userAgent: navigator.userAgent,
            url: window.location.href
          });
        }
        originalConsoleError.apply(console, args);
      };
    }
  }

  private handleError(errorInfo: ErrorInfo): void {
    // Add to queue
    this.errorQueue.push(errorInfo);
    
    // Keep queue size manageable
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue.shift();
    }

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Application Error');
      console.error('Message:', errorInfo.message);
      if (errorInfo.stack) {
        console.error('Stack:', errorInfo.stack);
      }
      if (errorInfo.componentStack) {
        console.error('Component Stack:', errorInfo.componentStack);
      }
      console.error('Timestamp:', errorInfo.timestamp);
      console.error('URL:', errorInfo.url);
      console.groupEnd();
    }

    // In production, you might want to send errors to a service like Sentry
    if (process.env.NODE_ENV === 'production') {
      this.sendErrorToService(errorInfo);
    }
  }

  private sendErrorToService(errorInfo: ErrorInfo): void {
    // This is where you would send errors to your error tracking service
    // For now, we'll just log them
    console.error('Production Error:', errorInfo);
  }

  // Public method to manually log errors
  logError(error: Error, componentStack?: string): void {
    this.handleError({
      message: error.message,
      stack: error.stack,
      componentStack,
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href
    });
  }

  // Get error queue for debugging
  getErrorQueue(): ErrorInfo[] {
    return [...this.errorQueue];
  }

  // Clear error queue
  clearErrorQueue(): void {
    this.errorQueue = [];
  }
}

// Export singleton instance
export const errorHandler = ErrorHandler.getInstance();

// Utility function to wrap async functions with error handling
export const withErrorHandling = <T extends (...args: any[]) => any>(
  func: T,
  errorMessage?: string
): T => {
  return ((...args: Parameters<T>): ReturnType<T> => {
    try {
      const result = func(...args);
      
      // Handle promises
      if (result instanceof Promise) {
        return result.catch((error) => {
          errorHandler.logError(error);
          throw error;
        }) as ReturnType<T>;
      }
      
      return result;
    } catch (error) {
      errorHandler.logError(error as Error);
      throw error;
    }
  }) as T;
};

// Utility function to create error-safe event handlers
export const createSafeEventHandler = <T extends (...args: any[]) => any>(
  handler: T,
  fallback?: () => void
): T => {
  return ((...args: Parameters<T>): ReturnType<T> => {
    try {
      return handler(...args);
    } catch (error) {
      errorHandler.logError(error as Error);
      if (fallback) {
        fallback();
      }
      return undefined as ReturnType<T>;
    }
  }) as T;
};

// React error boundary helper
export const createErrorBoundary = (
  errorCallback?: (error: Error, errorInfo: ErrorInfo) => void
) => {
  return class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; error?: Error }
  > {
    constructor(props: { children: React.ReactNode }) {
      super(props);
      this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error) {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      errorHandler.logError(error, errorInfo.componentStack);
      
      if (errorCallback) {
        errorCallback(error, {
          message: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
          timestamp: new Date(),
          userAgent: navigator.userAgent,
          url: window.location.href
        });
      }
    }

    render() {
      if (this.state.hasError) {
        return (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <h2 className="text-red-800 font-semibold mb-2">Something went wrong</h2>
            <p className="text-red-600 text-sm">
              An error occurred while rendering this component.
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: undefined })}
              className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        );
      }

      return this.props.children;
    }
  };
};
