import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  variant?: "default" | "destructive" | "warning" | "info";
  loading?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  variant = "default",
  loading = false,
  disabled = false,
  size = "md",
}) => {
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      onOpenChange(false);
    }
  };

  const handleConfirm = () => {
    onConfirm();
  };

  const variantConfig = {
    default: {
      icon: <CheckCircle className="h-6 w-6 text-blue-600" />,
      confirmVariant: "default" as const,
      iconBgColor: "bg-blue-50",
      titleColor: "text-gray-900",
    },
    destructive: {
      icon: <XCircle className="h-6 w-6 text-red-600" />,
      confirmVariant: "destructive" as const,
      iconBgColor: "bg-red-50",
      titleColor: "text-gray-900",
    },
    warning: {
      icon: <AlertTriangle className="h-6 w-6 text-amber-600" />,
      confirmVariant: "default" as const,
      iconBgColor: "bg-amber-50",
      titleColor: "text-gray-900",
    },
    info: {
      icon: <Info className="h-6 w-6 text-blue-600" />,
      confirmVariant: "default" as const,
      iconBgColor: "bg-blue-50",
      titleColor: "text-gray-900",
    },
  };

  const config = variantConfig[variant];

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn("gap-6", sizeClasses[size])}
        aria-describedby={
          description ? "confirm-dialog-description" : undefined
        }
      >
        <DialogHeader>
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div
              className={cn(
                "flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full",
                config.iconBgColor
              )}
            >
              {config.icon}
            </div>

            {/* Title and Description */}
            <div className="flex-1 pt-1">
              {title && (
                <DialogTitle
                  className={cn("text-lg font-semibold", config.titleColor)}
                >
                  {title}
                </DialogTitle>
              )}
              {description && (
                <DialogDescription
                  id="confirm-dialog-description"
                  className="mt-2 text-sm text-gray-600"
                >
                  {description}
                </DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Custom content */}
        {children && <div className="text-sm text-gray-600">{children}</div>}

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant={config.confirmVariant}
            onClick={handleConfirm}
            disabled={disabled || loading}
            className="w-full sm:w-auto"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Processing...
              </div>
            ) : (
              confirmText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Convenience components for common use cases
export const DeleteConfirmDialog: React.FC<
  Omit<ConfirmDialogProps, "variant" | "title" | "confirmText">
> = ({ description = "This action cannot be undone.", ...props }) => (
  <ConfirmDialog
    {...props}
    variant="destructive"
    title="Are you sure?"
    description={description}
    confirmText="Delete"
  />
);

export const SaveConfirmDialog: React.FC<
  Omit<ConfirmDialogProps, "variant" | "title" | "confirmText">
> = ({
  description = "Are you sure you want to save these changes?",
  ...props
}) => (
  <ConfirmDialog
    {...props}
    variant="default"
    title="Save Changes"
    description={description}
    confirmText="Save"
  />
);

export const WarningConfirmDialog: React.FC<
  Omit<ConfirmDialogProps, "variant">
> = (props) => <ConfirmDialog {...props} variant="warning" />;
