import React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2, type LucideIcon } from "lucide-react";

// Define ButtonProps locally since it's not exported
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  size?: "default" | "sm" | "lg" | "icon";
  asChild?: boolean;
}

export interface ActionButtonProps extends Omit<ButtonProps, "children"> {
  children?: React.ReactNode;
  loading?: boolean;
  loadingText?: string;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  tooltip?: string;
  confirmAction?: boolean;
  onConfirm?: () => void;
  fullWidth?: boolean;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  children,
  loading = false,
  loadingText,
  icon: Icon,
  iconPosition = "left",
  tooltip,
  confirmAction = false,
  onConfirm,
  fullWidth = false,
  disabled,
  onClick,
  className,
  variant = "default",
  size = "default",
  ...props
}) => {
  const [showConfirm, setShowConfirm] = React.useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (confirmAction && !showConfirm) {
      e.preventDefault();
      setShowConfirm(true);
      // Reset confirmation after 3 seconds
      setTimeout(() => setShowConfirm(false), 3000);
      return;
    }

    if (showConfirm && onConfirm) {
      onConfirm();
      setShowConfirm(false);
    } else if (onClick) {
      onClick(e);
    }
  };

  const isDisabled = disabled || loading;

  const buttonContent = () => {
    if (loading) {
      return (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {loadingText || "Loading..."}
        </>
      );
    }

    if (showConfirm) {
      return confirmAction ? "Click again to confirm" : children;
    }

    if (Icon && children) {
      return iconPosition === "left" ? (
        <>
          <Icon className="h-4 w-4" />
          {children}
        </>
      ) : (
        <>
          {children}
          <Icon className="h-4 w-4" />
        </>
      );
    }

    if (Icon && !children) {
      return <Icon className="h-4 w-4" />;
    }

    return children;
  };

  const buttonElement = (
    <Button
      {...props}
      variant={showConfirm ? "destructive" : variant}
      size={size}
      disabled={isDisabled}
      onClick={handleClick}
      className={cn(
        "relative transition-all duration-200",
        fullWidth && "w-full",
        Icon &&
          children &&
          iconPosition === "left" &&
          "flex items-center gap-2",
        Icon &&
          children &&
          iconPosition === "right" &&
          "flex items-center gap-2 flex-row-reverse",
        loading && "cursor-not-allowed opacity-80",
        showConfirm && "animate-pulse",
        className
      )}
      aria-label={
        tooltip || (typeof children === "string" ? children : undefined)
      }
      aria-describedby={
        tooltip ? `${props.id || "action-button"}-tooltip` : undefined
      }
    >
      {buttonContent()}
    </Button>
  );

  // If tooltip is provided, wrap with a simple tooltip implementation
  if (tooltip && !loading && !isDisabled) {
    return (
      <div className="relative group">
        {buttonElement}
        <div
          id={`${props.id || "action-button"}-tooltip`}
          className={cn(
            "absolute z-50 px-2 py-1 text-xs font-medium text-white bg-gray-900 rounded-md shadow-lg",
            "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
            "pointer-events-none",
            "bottom-full left-1/2 transform -translate-x-1/2 mb-2",
            "before:content-[''] before:absolute before:top-full before:left-1/2 before:transform before:-translate-x-1/2",
            "before:border-4 before:border-transparent before:border-t-gray-900"
          )}
          role="tooltip"
        >
          {tooltip}
        </div>
      </div>
    );
  }

  return buttonElement;
};

// Convenience components for common use cases
export const PrimaryActionButton: React.FC<
  Omit<ActionButtonProps, "variant">
> = (props) => <ActionButton {...props} variant="default" />;

export const SecondaryActionButton: React.FC<
  Omit<ActionButtonProps, "variant">
> = (props) => <ActionButton {...props} variant="secondary" />;

export const DestructiveActionButton: React.FC<
  Omit<ActionButtonProps, "variant">
> = (props) => (
  <ActionButton {...props} variant="destructive" confirmAction={true} />
);

export const GhostActionButton: React.FC<Omit<ActionButtonProps, "variant">> = (
  props
) => <ActionButton {...props} variant="ghost" />;
