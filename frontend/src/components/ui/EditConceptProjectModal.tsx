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
  useUpdateConceptProject,
  useDeleteConceptProject,
} from "@/hooks/conceptProjects";
import { Trash2 } from "lucide-react";
import { LoadingSpinner } from "./loading-spinner";
import { Textarea } from "./textarea";

const editConceptProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
  system_prompt: z.string().optional(),
});

type EditConceptProjectForm = z.infer<typeof editConceptProjectSchema>;

interface EditConceptProjectModalProps {
  projectId: string;
  projectName: string;
  system_prompt?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleteSuccess?: () => void;
}

export const EditConceptProjectModal: React.FC<
  EditConceptProjectModalProps
> = ({
  projectId,
  projectName,
  system_prompt,
  isOpen,
  onClose,
  onDeleteSuccess,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Update Concept Project mutation
  const { mutateAsync: updateMutationAsync, isPending: isUpdating } =
    useUpdateConceptProject();

  // Delete Concept Project mutation
  const { mutateAsync: deleteMutationAsync, isPending: isDeleting } =
    useDeleteConceptProject();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<EditConceptProjectForm>({
    resolver: zodResolver(editConceptProjectSchema),
    defaultValues: {
      name: projectName,
      system_prompt: system_prompt ?? "",
    },
  });

  const isLoading = isSubmitting || isUpdating || isDeleting;

  // Reset form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      reset({
        name: projectName,
        system_prompt: system_prompt ?? "",
      });
    }
  }, [isOpen, projectName, system_prompt, reset]);

  const handleUpdate = async (data: EditConceptProjectForm) => {
    try {
      await updateMutationAsync({
        id: projectId,
        name: data.name,
        system_prompt: data.system_prompt ?? null,
      });

      toast.success("Concept project updated successfully");
      onClose();
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        error.message.includes("unique constraint")
      ) {
        toast.error("Project name must be unique. Please try again.");
      } else {
        toast.error("Failed to edit concept project. Please try again.");
      }
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutationAsync(projectId);
      toast.success("Concept project deleted successfully");
      setShowDeleteConfirm(false);
      onClose();
      onDeleteSuccess?.();
    } catch (error) {
      console.error("Failed to delete concept project:", error);
      toast.error("Failed to delete concept project. Please try again.");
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
            <DialogTitle>Edit Concept Project</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Update the concept project details or delete the project.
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

            <div className="space-y-2">
              <Label htmlFor="system_prompt" className="text-sm font-medium">
                System Prompt (Optional)
              </Label>
              <Textarea
                id="system_prompt"
                {...register("system_prompt")}
                placeholder="Enter system prompt"
                disabled={isLoading}
                rows={4}
              />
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
        title="Delete Concept Project"
        description={`Are you sure you want to delete "${projectName}"? This action cannot be undone and will permanently remove all project data.`}
        confirmText="Delete Project"
        cancelText="Cancel"
        variant="destructive"
        loading={isDeleting}
      />
    </>
  );
};
