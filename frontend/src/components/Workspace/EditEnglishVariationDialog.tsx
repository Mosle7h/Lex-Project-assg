import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface EditEnglishVariationDialogProps {
  open: boolean;
  initialValue: string;
  loading?: boolean;
  onCancel: () => void;
  onSave: (value: string) => Promise<void> | void;
  title?: string;
}

export const EditEnglishVariationDialog: React.FC<
  EditEnglishVariationDialogProps
> = ({
  open,
  initialValue,
  loading,
  onCancel,
  onSave,
  title = "Edit English Variation",
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (open) setValue(initialValue);
  }, [open, initialValue]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Input
          placeholder="Enter variation"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button disabled={loading} onClick={() => onSave(value.trim())}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditEnglishVariationDialog;
