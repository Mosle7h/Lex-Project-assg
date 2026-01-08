import { AlertCircle, RefreshCw, Wifi, Server, FileX } from "lucide-react";
import { Button } from "./button";
import { LoadingSpinner } from "./loading-spinner";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  error?: Error | null;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
  title?: string;
  description?: string;
  showRetry?: boolean;
}

export function ErrorState({
  error,
  onRetry,
  isRetrying = false,
  className,
  title,
  description,
  showRetry = true,
}: ErrorStateProps) {
  // Determine error type and appropriate messaging
  const getErrorInfo = () => {
    if (title && description) {
      return { title, description, icon: AlertCircle };
    }

    if (!error) {
      return {
        title: "Something went wrong",
        description: "An unexpected error occurred. Please try again.",
        icon: AlertCircle,
      };
    }

    const message = error.message.toLowerCase();

    if (message.includes("network") || message.includes("fetch")) {
      return {
        title: "Connection Error",
        description:
          "Unable to connect to the server. Please check your internet connection and try again.",
        icon: Wifi,
      };
    }

    if (message.includes("500") || message.includes("server")) {
      return {
        title: "Server Error",
        description:
          "The server is experiencing issues. Please try again in a few moments.",
        icon: Server,
      };
    }

    if (message.includes("404") || message.includes("not found")) {
      return {
        title: "Not Found",
        description: "The requested resource could not be found.",
        icon: FileX,
      };
    }

    return {
      title: "Error",
      description:
        error.message || "An unexpected error occurred. Please try again.",
      icon: AlertCircle,
    };
  };

  const {
    title: errorTitle,
    description: errorDescription,
    icon: Icon,
  } = getErrorInfo();

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4",
        className
      )}
    >
      <div className="text-center max-w-md">
        <div className="mb-4">
          <Icon className="h-12 w-12 text-red-500 mx-auto" />
        </div>

        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {errorTitle}
        </h3>

        <p className="text-gray-600 mb-6">{errorDescription}</p>

        {showRetry && onRetry && (
          <Button
            onClick={onRetry}
            disabled={isRetrying}
            variant="outline"
            className="min-w-32"
          >
            {isRetrying ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Retrying...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

// Specialized error states for common scenarios
export function NetworkErrorState({
  onRetry,
  isRetrying,
}: Pick<ErrorStateProps, "onRetry" | "isRetrying">) {
  return (
    <ErrorState
      title="Connection Error"
      description="Unable to connect to the server. Please check your internet connection and try again."
      onRetry={onRetry}
      isRetrying={isRetrying}
    />
  );
}

export function ServerErrorState({
  onRetry,
  isRetrying,
}: Pick<ErrorStateProps, "onRetry" | "isRetrying">) {
  return (
    <ErrorState
      title="Server Error"
      description="The server is experiencing issues. Please try again in a few moments."
      onRetry={onRetry}
      isRetrying={isRetrying}
    />
  );
}

export function NotFoundErrorState({
  onRetry,
  isRetrying,
}: Pick<ErrorStateProps, "onRetry" | "isRetrying">) {
  return (
    <ErrorState
      title="Not Found"
      description="The requested resource could not be found."
      onRetry={onRetry}
      isRetrying={isRetrying}
      showRetry={false}
    />
  );
}
