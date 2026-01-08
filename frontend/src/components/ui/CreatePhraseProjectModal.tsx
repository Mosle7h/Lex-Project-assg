import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Button } from "./button";
import { Input } from "./input";
import { LoadingSpinner } from "./loading-spinner";
import { phraseProjectsApi } from "@/services/api";
import { queryKeys } from "@/services/api_client";
import type { PhraseProjectCreate } from "@/types/api";

const phraseProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
});

type PhraseProjectFormData = z.infer<typeof phraseProjectSchema>;

interface CreatePhraseProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreatePhraseProjectModal({
  open,
  onOpenChange,
}: CreatePhraseProjectModalProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PhraseProjectFormData>({
    resolver: zodResolver(phraseProjectSchema),
    defaultValues: {
      name: "",
    },
  });

  const resetAndClose = () => {
    reset();
    onOpenChange(false);
  };

  const createMutation = useMutation({
    mutationFn: async (data: PhraseProjectFormData) =>
      phraseProjectsApi.create(data as PhraseProjectCreate),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.phraseProjects,
      });
      resetAndClose();
      toast.success("Phrase project created successfully");
    },
    onError: (error) => {
      if (error?.message?.includes("unique constraint")) {
        toast.error("Project name must be unique. Please try again.");
      } else {
        toast.error("Failed to create phrase project. Please try again.");
      }
    },
  });

  const onSubmit = (data: PhraseProjectFormData) => {
    createMutation.mutate(data);
  };

  const handleClose = () => {
    if (!isSubmitting && !createMutation.isPending) {
      resetAndClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Phrase Project</DialogTitle>
          <DialogDescription>
            Create a new phrase project to organize phrases.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Project Name *
            </label>
            <Input
              id="name"
              {...register("name")}
              placeholder="Enter project name"
              disabled={isSubmitting || createMutation.isPending}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting || createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createMutation.isPending}
              className="min-w-20"
            >
              {isSubmitting || createMutation.isPending ? (
                <LoadingSpinner size="sm" />
              ) : (
                "Create"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
