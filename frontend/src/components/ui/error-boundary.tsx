import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  RefreshCw,
  Home,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
} from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  showDetails?: boolean;
  showReportButton?: boolean;
  className?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
      showDetails: false,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    // Log error to console in development
    if (import.meta.env.DEV) {
      console.error("ErrorBoundary caught an error:", error, errorInfo);
    }

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  private handleGoHome = () => {
    window.location.href = "/";
  };

  private toggleDetails = () => {
    this.setState((prev) => ({
      showDetails: !prev.showDetails,
    }));
  };

  private copyErrorDetails = () => {
    const { error, errorInfo } = this.state;
    const errorDetails = `
Error: ${error?.message}
Stack: ${error?.stack}
Component Stack: ${errorInfo?.componentStack}
    `.trim();

    navigator.clipboard.writeText(errorDetails).then(() => {
      // Could show a toast here
      console.log("Error details copied to clipboard");
    });
  };

  private reportError = () => {
    // Placeholder for error reporting functionality
    console.log("Report error functionality would be implemented here");
  };

  public render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, errorInfo, showDetails } = this.state;
      const {
        showDetails: showDetailsDefault = true,
        showReportButton = false,
      } = this.props;

      return (
        <div
          className={cn(
            "flex items-center justify-center min-h-[400px] p-4",
            this.props.className
          )}
        >
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>
              </div>
              <CardTitle className="text-xl font-semibold text-gray-900">
                Something went wrong
              </CardTitle>
              <p className="text-sm text-gray-600 mt-2">
                An unexpected error occurred. You can try refreshing the page or
                go back to the home page.
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Error message */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-800 font-medium">
                    {error.message}
                  </p>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={this.handleRetry}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
                <Button
                  variant="outline"
                  onClick={this.handleGoHome}
                  className="flex items-center gap-2"
                >
                  <Home className="h-4 w-4" />
                  Go Home
                </Button>
              </div>

              {/* Error details (development/debug mode) */}
              {showDetailsDefault && error && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-700">
                      Error Details
                    </h4>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={this.copyErrorDetails}
                        className="flex items-center gap-1 text-xs"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </Button>
                      {showReportButton && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={this.reportError}
                          className="flex items-center gap-1 text-xs"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Report
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={this.toggleDetails}
                        className="flex items-center gap-1 text-xs"
                      >
                        {showDetails ? (
                          <>
                            <ChevronUp className="h-3 w-3" />
                            Hide
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3 w-3" />
                            Show
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {showDetails && (
                    <div className="space-y-3">
                      {/* Error stack */}
                      {error.stack && (
                        <div>
                          <Badge variant="outline" className="mb-2">
                            Stack Trace
                          </Badge>
                          <pre className="text-xs bg-gray-50 p-3 rounded-md overflow-auto max-h-40 whitespace-pre-wrap border">
                            {error.stack}
                          </pre>
                        </div>
                      )}

                      {/* Component stack */}
                      {errorInfo?.componentStack && (
                        <div>
                          <Badge variant="outline" className="mb-2">
                            Component Stack
                          </Badge>
                          <pre className="text-xs bg-gray-50 p-3 rounded-md overflow-auto max-h-40 whitespace-pre-wrap border">
                            {errorInfo.componentStack}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Functional component wrapper for hook-based usage
export const ErrorBoundaryWrapper: React.FC<Props> = (props) => {
  return <ErrorBoundary {...props} />;
};

export default ErrorBoundary;
