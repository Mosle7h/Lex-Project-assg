import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useUpdateSentenceProject,
  useDeleteSentenceProject,
} from "@/hooks/sentenceProjects";
import { Trash2 } from "lucide-react";
import { LoadingSpinner } from "./loading-spinner";

const editSentenceProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
});

type EditSentenceProjectForm = z.infer<typeof editSentenceProjectSchema>;

interface EditSentenceProjectModalProps {
  projectId: string;
  projectName: string;
  isOpen: boolean;
  onClose: () => void;
  onDeleteSuccess?: () => void;
}

export const EditSentenceProjectModal: React.FC<
  EditSentenceProjectModalProps
> = ({ projectId, projectName, isOpen, onClose, onDeleteSuccess }) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { mutateAsync: updateMutationAsync, isPending: isUpdating } =
    useUpdateSentenceProject();
  const { mutateAsync: deleteMutationAsync, isPending: isDeleting } =
    useDeleteSentenceProject();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<EditSentenceProjectForm>({
    resolver: zodResolver(editSentenceProjectSchema),
    defaultValues: {
      name: projectName,
    },
  });

  const isLoading = isSubmitting || isUpdating || isDeleting;

  React.useEffect(() => {
    if (isOpen) {
      reset({ name: projectName });
    }
  }, [isOpen, projectName, reset]);

  const handleUpdate = async (data: EditSentenceProjectForm) => {
    try {
      await updateMutationAsync({ id: projectId, name: data.name });
      toast.success("Sentence project updated successfully");
      onClose();
    } catch {
      toast.error("Failed to edit sentence project. Please try again.");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutationAsync(projectId);
      toast.success("Sentence project deleted successfully");
      setShowDeleteConfirm(false);
      onClose();
      onDeleteSuccess?.();
    } catch {
      toast.error("Failed to delete sentence project. Please try again.");
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Sentence Project</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Update the sentence project details or delete the project.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(handleUpdate)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium">
                Project Name *
              </Label>
              <Input
                id="name"
                {...register("name")}
                placeholder="Enter project name"
                disabled={isLoading}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isLoading}
                className="sm:mr-auto flex items-center gap-1.5"
              >
                <Trash2 className="h-4 w-4" />
                Delete Project
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading || !isDirty}>
                {isUpdating ? (
                  <>
                    <LoadingSpinner className="mr-2" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title="Delete Sentence Project"
        description={`Are you sure you want to delete "${projectName}"? This action cannot be undone and will permanently remove all project data.`}
        confirmText="Delete Project"
        cancelText="Cancel"
        variant="destructive"
        loading={isDeleting}
      />
    </>
  );
};
