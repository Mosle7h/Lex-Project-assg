import { useForm } from "react-hook-form";
import { useState, useRef } from "react";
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
import { Import } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { LoadingSpinner } from "./loading-spinner";
import { conceptProjectsApi } from "@/services/api";
import { queryKeys } from "@/services/api_client";
import type { ConceptProjectCreate } from "@/types/api";
import { Textarea } from "./textarea";

// Validation schema
const conceptProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
  system_prompt: z.string().optional(),
});

type ConceptProjectFormData = z.infer<typeof conceptProjectSchema>;

interface CreateConceptProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateConceptProjectModal({
  open,
  onOpenChange,
}: CreateConceptProjectModalProps) {
  const queryClient = useQueryClient();

  // state and refs for CSV Import
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ConceptProjectFormData>({
    resolver: zodResolver(conceptProjectSchema),
    defaultValues: {
      name: "",
      system_prompt: "",
    },
  });

  const resetAndClose = () => {
    reset();
    setSelectedFile(null); // Clear selected file
    setImportError(null); // Clear error
    onOpenChange(false);
  };

  const createMutation = useMutation({
    mutationFn: async (variables: {
      data: ConceptProjectFormData;
      import_json_file: File | null;
    }) => {
      const { data, import_json_file } = variables;
      return conceptProjectsApi.create(
        data as ConceptProjectCreate,
        import_json_file
      );
    },
    onSuccess: () => {
      // Invalidate and refetch project lists
      queryClient.invalidateQueries({
        queryKey: queryKeys.conceptProjects,
      });

      // Reset form and close modal
      resetAndClose();
      toast.success("Concept project created successfully");
    },
    onError: (error) => {
      if (error?.message?.includes("unique constraint")) {
        toast.error("Project name must be unique. Please try again.");
      } else {
        toast.error("Failed to create concept project. " + error.message);
      }
    },
  });

  const onSubmit = (data: ConceptProjectFormData) => {
    createMutation.mutate({ data, import_json_file: selectedFile });
  };

  const handleClose = () => {
    if (!isSubmitting && !createMutation.isPending) {
      resetAndClose();
    }
  };

  const handleFileSelectClick = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Validate file type
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".json")) {
      setImportError("Invalid file type. Please select a .json");
      setSelectedFile(null);
      return;
    }

    setImportError(null);
    setSelectedFile(file);

    // Reset input so user can reselect the same file if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Concept Project</DialogTitle>
          <DialogDescription>
            Create a new concept project to organize learning concepts.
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

          <div className="space-y-2">
            <label htmlFor="system_prompt" className="text-sm font-medium">
              System Prompt (Optional)
            </label>
            <Textarea
              id="system_prompt"
              {...register("system_prompt")}
              placeholder="Enter system prompt"
              disabled={isSubmitting || createMutation.isPending}
              rows={4}
            />
          </div>

          {selectedFile && !importError && (
            <p className="text-sm text-muted-foreground">
              Selected: {selectedFile.name}
            </p>
          )}
          {importError && (
            <p className="text-sm text-destructive">{importError}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting || createMutation.isPending}
            >
              Cancel
            </Button>

            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleFileSelectClick}
                disabled={createMutation.isPending}
                className="w-full"
              >
                <Import className="h-4 w-4 mr-2" />
                {selectedFile ? "Change Import File" : "Import JSON File"}
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={handleFileChange}
              />
            </div>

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
