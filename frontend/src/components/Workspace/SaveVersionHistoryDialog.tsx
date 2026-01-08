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
import { CheckCircle } from "lucide-react";

interface SaveVersionHistoryDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  isSaving: boolean;
  onSave: () => Promise<void>;
  onDiscard: () => void;
}

export const SaveVersionHistoryDialog: React.FC<
  SaveVersionHistoryDialogProps
> = ({ open, setOpen, isSaving, onSave, onDiscard }) => {
  // Cancel just closes the dialog
  const handleCancel = () => setOpen(false);

  // Discard closes the dialog and calls onDiscard
  const handleDiscard = () => {
    setOpen(false);
    onDiscard();
  };

  // Save calls onSave (async), then closes the dialog if successful
  const handleSave = async () => {
    await onSave();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="gap-6 max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-50">
              <CheckCircle className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1 pt-1">
              <DialogTitle className="text-lg font-semibold text-gray-900">
                Save Changes
              </DialogTitle>
              <DialogDescription className="mt-2 text-sm text-gray-600">
                You have unsaved changes. Would you like to save them before
                opening version history? If you don't save, your changes will be
                lost when you view older versions.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSaving}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDiscard}
            disabled={isSaving}
            className="w-full sm:w-auto"
          >
            Discard Changes & Continue
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={handleSave}
            disabled={isSaving}
            className="w-full sm:w-auto"
          >
            {isSaving ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving...
              </div>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
