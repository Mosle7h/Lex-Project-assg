import { useForm } from "react-hook-form";
import { useState, useMemo, useRef } from "react";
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
import { Check, ChevronDown, Import } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { LoadingSpinner } from "./loading-spinner";
import { functionProjectsApi } from "@/services/api";
import { queryKeys } from "@/services/api_client";
import type {
  ConceptProjectRead,
  FunctionLevelProjectCreate,
} from "@/types/api";
import { useConceptProjects } from "@/hooks/conceptProjects";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "./label";

// Validation schema
const functionProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
  concept_project_id: z
    .string()
    .optional()
    .transform((val) => (val && val.trim() !== "" ? val : undefined)),
});

type FunctionProjectFormData = z.infer<typeof functionProjectSchema>;

interface CreateFunctionProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateFunctionProjectModal({
  open,
  onOpenChange,
}: CreateFunctionProjectModalProps) {
  const queryClient = useQueryClient();

  const [projectSearch, setProjectSearch] = useState("");
  const [selectedProject, setSelectedProject] =
    useState<ConceptProjectRead | null>(null);

  // state and refs for CSV Import
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: conceptProjects } = useConceptProjects();

  const sortedConceptProjects = conceptProjects?.data.sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const filteredConceptProjects = useMemo(
    () =>
      sortedConceptProjects?.filter((project) =>
        project.name.toLowerCase().includes(projectSearch.toLowerCase())
      ),
    [sortedConceptProjects, projectSearch]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<FunctionProjectFormData>({
    resolver: zodResolver(functionProjectSchema),
    defaultValues: {
      name: "",
      concept_project_id: undefined,
    },
  });

  const resetAndClose = () => {
    reset();
    setSelectedProject(null); // Clear selected project
    setSelectedFile(null); // Clear selected file
    setImportError(null); // Clear error
    onOpenChange(false);
  };

  const createMutation = useMutation({
    mutationFn: async (variables: {
      data: FunctionProjectFormData;
      import_json_file: File | null;
    }) => {
      const { data, import_json_file } = variables;
      return functionProjectsApi.create(
        data as FunctionLevelProjectCreate,
        import_json_file
      );
    },
    onSuccess: () => {
      // Invalidate and refetch project lists
      queryClient.invalidateQueries({
        queryKey: queryKeys.functionProjects,
      });

      // Reset form and close modal
      resetAndClose();
      toast.success("Function project created successfully");
    },
    onError: (error) => {
      if (error?.message?.includes("unique constraint")) {
        toast.error("Project name must be unique. Please try again.");
      } else {
        toast.error(error.message);
      }
    },
  });

  const onSubmit = (data: FunctionProjectFormData) => {
    // Clean up the data - remove empty concept_project_id
    const cleanedData = { ...data };
    if (
      !cleanedData.concept_project_id ||
      cleanedData.concept_project_id.trim() === ""
    ) {
      delete cleanedData.concept_project_id;
    }

    createMutation.mutate({
      data: cleanedData,
      import_json_file: selectedFile,
    });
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

    if (!file.name.toLowerCase().endsWith(".json")) {
      setImportError("Invalid file type. Please select a .json file.");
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
          <DialogTitle>Create New Function Project</DialogTitle>
          <DialogDescription>
            Create a new function project to organize language functions.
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
            <Label htmlFor="concept_project_id" className="text-sm font-medium">
              Associated Concept Project (Optional)
            </Label>
            <DropdownMenu
              onOpenChange={(isOpen) => {
                if (!isOpen) {
                  setProjectSearch("");
                }
              }}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={createMutation.isPending}
                >
                  {selectedProject ? selectedProject.name : "Select Project"}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="p-2">
                  <Input
                    placeholder="Search projects..."
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <DropdownMenuSeparator />
                {selectedProject && (
                  <>
                    <DropdownMenuItem
                      key="clear-project"
                      onSelect={() => {
                        setSelectedProject(null);
                        setValue("concept_project_id", undefined);
                      }}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear project
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredConceptProjects?.length === 0 && (
                  <DropdownMenuItem disabled className="justify-center">
                    No projects found.
                  </DropdownMenuItem>
                )}
                {filteredConceptProjects?.map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    onSelect={() => {
                      setSelectedProject(project);
                      setValue("concept_project_id", project.id);
                    }}
                    className="flex items-center justify-between"
                  >
                    {project.name}
                    {selectedProject?.id === project.id && (
                      <Check className="h-4 w-4" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {errors.concept_project_id && (
              <p className="text-sm text-destructive">
                {errors.concept_project_id.message}
              </p>
            )}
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
                {selectedFile ? "Change JSON File" : "Import JSON File"}
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                accept=".json"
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
