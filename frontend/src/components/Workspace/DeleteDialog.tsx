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
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

interface DeleteDialogProps {
  type: "concept" | "function";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
  deleteAsync: () => Promise<void>;
  loading?: boolean;
  description: string;
  projectId: string;
}

export const DeleteDialog: React.FC<DeleteDialogProps> = ({
  type,
  open,
  onOpenChange,
  deleteAsync,
  loading = false,
  description,
  projectId,
}) => {
  const navigate = useNavigate();
  const handleDelete = async () => {
    try {
      await deleteAsync();
      toast.success(`${type} deleted successfully.`);
      navigate({
        to: `/${type}-projects/$projectId`,
        params: { projectId: projectId },
        search: {},
        ignoreBlocker: true,
      });
    } catch (error) {
      toast.error(`Failed to delete ${type}.`);
      console.error(error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you absolutely sure?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
