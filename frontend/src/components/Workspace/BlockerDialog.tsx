import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";

interface BlockerDialogProps {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
  loading?: boolean;
}

export const BlockerDialog: React.FC<BlockerDialogProps> = ({
  open,
  onStay,
  onLeave,
  loading = false,
}) => (
  <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onStay()}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogDescription>
          You have unsaved changes. Are you sure you want to leave this page?
          Your changes will be lost.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onClick={onStay} disabled={loading}>
          Stay
        </Button>
        <Button onClick={onLeave} disabled={loading}>
          Leave
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
