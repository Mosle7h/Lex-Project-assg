import React from "react";
import { useRouter, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft, ChevronLeft } from "lucide-react";

export interface BackButtonProps {
  to?: string;
  children?: React.ReactNode;
  variant?: "default" | "outline" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  icon?: "arrow" | "chevron";
  showText?: boolean;
  className?: string;
  fallbackText?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export const BackButton: React.FC<BackButtonProps> = ({
  to,
  children = "Back",
  variant = "ghost",
  size = "default",
  icon = "arrow",
  showText = true,
  className,
  fallbackText = "Go Back",
  onClick,
  disabled = false,
}) => {
  const router = useRouter();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (to) {
      // Navigate to specific route
      router.navigate({ to });
    } else {
      // Go back in history
      if (window.history.length > 1) {
        window.history.back();
      } else {
        // Fallback to home page if no history
        router.navigate({ to: "/" });
      }
    }
  };

  const IconComponent = icon === "chevron" ? ChevronLeft : ArrowLeft;

  const buttonContent = (
    <>
      <IconComponent
        className={cn(
          "transition-transform duration-200 group-hover:-translate-x-0.5",
          size === "icon" ? "h-4 w-4" : "h-4 w-4"
        )}
      />
      {showText && !size?.includes("icon") && (
        <span className="ml-1">{children || fallbackText}</span>
      )}
    </>
  );

  // If a specific route is provided, use Link component
  if (to) {
    return (
      <Link to={to} disabled={disabled}>
        <Button
          variant={variant}
          size={size}
          disabled={disabled}
          className={cn(
            "group flex items-center gap-1 transition-all duration-200",
            "hover:gap-2", // Slight spacing animation on hover
            className
          )}
          aria-label={typeof children === "string" ? children : fallbackText}
        >
          {buttonContent}
        </Button>
      </Link>
    );
  }

  // Otherwise use regular button with onClick handler
  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        "group flex items-center gap-1 transition-all duration-200",
        "hover:gap-2", // Slight spacing animation on hover
        className
      )}
      aria-label={typeof children === "string" ? children : fallbackText}
    >
      {buttonContent}
    </Button>
  );
};

// Convenience components for common use cases
export const BackToHomeButton: React.FC<Omit<BackButtonProps, "to">> = (
  props
) => <BackButton {...props} to="/" children="Back to Home" />;

export const BackArrowButton: React.FC<
  Omit<BackButtonProps, "icon" | "showText">
> = (props) => (
  <BackButton {...props} icon="arrow" showText={false} size="icon" />
);

export const BackLinkButton: React.FC<Omit<BackButtonProps, "variant">> = (
  props
) => <BackButton {...props} variant="link" />;
