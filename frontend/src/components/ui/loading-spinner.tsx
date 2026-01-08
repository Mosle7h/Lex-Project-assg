import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface LoadingSpinnerProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  text?: string;
  centered?: boolean;
  variant?: "spinner" | "dots" | "pulse";
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = "md",
  className,
  text,
  centered = false,
  variant = "spinner",
}) => {
  const sizeClasses = {
    xs: "h-3 w-3",
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
    xl: "h-12 w-12",
  };

  const textSizes = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-xl",
  };

  const renderSpinner = () => {
    switch (variant) {
      case "dots":
        return (
          <div className={cn("flex space-x-1", sizeClasses[size])}>
            <div
              className={cn(
                "bg-current rounded-full animate-pulse",
                size === "xs"
                  ? "h-1 w-1"
                  : size === "sm"
                  ? "h-1.5 w-1.5"
                  : "h-2 w-2"
              )}
              style={{ animationDelay: "0ms" }}
            />
            <div
              className={cn(
                "bg-current rounded-full animate-pulse",
                size === "xs"
                  ? "h-1 w-1"
                  : size === "sm"
                  ? "h-1.5 w-1.5"
                  : "h-2 w-2"
              )}
              style={{ animationDelay: "150ms" }}
            />
            <div
              className={cn(
                "bg-current rounded-full animate-pulse",
                size === "xs"
                  ? "h-1 w-1"
                  : size === "sm"
                  ? "h-1.5 w-1.5"
                  : "h-2 w-2"
              )}
              style={{ animationDelay: "300ms" }}
            />
          </div>
        );

      case "pulse":
        return (
          <div
            className={cn(
              "bg-current rounded-full animate-pulse",
              sizeClasses[size]
            )}
          />
        );

      case "spinner":
      default:
        return (
          <Loader2
            className={cn("animate-spin text-current", sizeClasses[size])}
          />
        );
    }
  };

  const content = (
    <div
      className={cn(
        "flex items-center gap-3",
        text ? "flex-row" : "justify-center",
        className
      )}
    >
      {renderSpinner()}
      {text && (
        <span className={cn("text-current font-medium", textSizes[size])}>
          {text}
        </span>
      )}
    </div>
  );

  if (centered) {
    return (
      <div className="flex items-center justify-center min-h-[200px] w-full">
        {content}
      </div>
    );
  }

  return content;
};

// Convenience components for common use cases
export const PageLoadingSpinner: React.FC<
  Omit<LoadingSpinnerProps, "centered" | "size" | "text">
> = (props) => (
  <LoadingSpinner {...props} centered={true} size="lg" text="Loading..." />
);

export const ButtonLoadingSpinner: React.FC<
  Omit<LoadingSpinnerProps, "size" | "centered">
> = (props) => <LoadingSpinner {...props} size="sm" centered={false} />;

export const InlineLoadingSpinner: React.FC<
  Omit<LoadingSpinnerProps, "centered">
> = (props) => <LoadingSpinner {...props} centered={false} />;
