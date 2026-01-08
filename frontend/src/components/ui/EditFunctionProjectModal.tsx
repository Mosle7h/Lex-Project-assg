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
  useUpdateFunctionProject,
  useDeleteFunctionProject,
} from "@/hooks/languageProjects";
import { Trash2, Check, ChevronDown, AlertTriangle } from "lucide-react";
import { LoadingSpinner } from "./loading-spinner";
import { useConceptProjects } from "@/hooks/conceptProjects";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ConceptProjectRead } from "@/types/api";

const editFunctionProjectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required")
    .max(100, "Name must be less than 100 characters"),
  concept_project_id: z.string().nullable(),
});

type EditFunctionProjectForm = z.infer<typeof editFunctionProjectSchema>;

interface EditFunctionProjectModalProps {
  projectId: string;
  projectName: string;
  concept_project_id?: string | null;
  isOpen: boolean;
  onClose: () => void;
  onDeleteSuccess?: () => void;
}

export const EditFunctionProjectModal: React.FC<
  EditFunctionProjectModalProps
> = ({
  projectId,
  projectName,
  concept_project_id,
  isOpen,
  onClose,
  onDeleteSuccess,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [selectedProject, setSelectedProject] =
    useState<ConceptProjectRead | null>(null);
  const [showProjectChangeWarning, setShowProjectChangeWarning] =
    useState(false);
  const [pendingFormData, setPendingFormData] =
    useState<EditFunctionProjectForm | null>(null);
  const [originalConceptProjectId, setOriginalConceptProjectId] = useState<
    string | null
  >(concept_project_id ?? null);

  // Fetch concept projects for dropdown
  const { data: conceptProjects, isLoading: isConceptProjectsLoading } =
    useConceptProjects();
  const sortedConceptProjects = conceptProjects?.data.sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const filteredConceptProjects = React.useMemo(
    () =>
      sortedConceptProjects?.filter((project) =>
        project.name.toLowerCase().includes(projectSearch.toLowerCase())
      ),
    [sortedConceptProjects, projectSearch]
  );

  // Update Function project mutation
  const { mutateAsync: updateMutationAsync, isPending: isUpdating } =
    useUpdateFunctionProject(projectId);

  // Delete Function project mutation
  const { mutateAsync: deleteMutationAsync, isPending: isDeleting } =
    useDeleteFunctionProject();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
    setValue,
  } = useForm<EditFunctionProjectForm>({
    resolver: zodResolver(editFunctionProjectSchema),
    defaultValues: {
      name: projectName,
      concept_project_id: concept_project_id ?? null,
    },
  });

  const isLoading = isSubmitting || isUpdating || isDeleting;

  // Sync selectedProject with prop and reset on modal open
  React.useEffect(() => {
    if (isOpen) {
      reset({
        name: projectName,
        concept_project_id: concept_project_id ?? null,
      });
      if (concept_project_id) {
        const found =
          sortedConceptProjects?.find((p) => p.id === concept_project_id) ||
          null;
        setSelectedProject(found);
      } else {
        setSelectedProject(null);
      }
      setProjectSearch("");
      setOriginalConceptProjectId(concept_project_id ?? null);
    }
  }, [isOpen, projectName, concept_project_id, reset, sortedConceptProjects]);

  const handleUpdate = async (
    data: EditFunctionProjectForm & { force?: boolean }
  ) => {
    // Only show warning if switching from a linked project to a different one (not from null)
    if (
      originalConceptProjectId && // only if previously linked
      data.concept_project_id !== originalConceptProjectId &&
      !data.force
    ) {
      setPendingFormData(data);
      setShowProjectChangeWarning(true);
      return;
    }
    try {
      await updateMutationAsync({
        name: data.name,
        concept_project_id: data.concept_project_id
          ? data.concept_project_id
          : null,
      });

      toast.success("Function project updated successfully");
      onClose();
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        error.message.includes("unique constraint")
      ) {
        toast.error("Project name must be unique. Please try again.");
      } else {
        toast.error("Failed to edit function project. Please try again.");
      }
    }
  };

  const handleConfirmProjectChange = async () => {
    if (pendingFormData) {
      setShowProjectChangeWarning(false);
      await handleUpdate({ ...pendingFormData, force: true });
      setPendingFormData(null);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMutationAsync(projectId);
      toast.success("Function project deleted successfully");
      setShowDeleteConfirm(false);
      onClose();
      onDeleteSuccess?.();
    } catch (error) {
      console.error("Failed to delete function project:", error);
      toast.error("Failed to delete function project. Please try again.");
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
            <DialogTitle>Edit Function Project</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Update the function project details or delete the project.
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
              <Label
                htmlFor="concept_project_id"
                className="text-sm font-medium"
              >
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
                    disabled={isLoading}
                  >
                    {selectedProject
                      ? selectedProject.name
                      : isConceptProjectsLoading
                      ? "Loading..."
                      : "Select Project"}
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
                          setValue("concept_project_id", null, {
                            shouldDirty: true,
                          });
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
                        setValue("concept_project_id", project.id, {
                          shouldDirty: true,
                        });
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
              {"concept_project_id" in errors && errors.concept_project_id && (
                <p className="text-sm text-destructive">
                  {errors.concept_project_id.message}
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

      {/* Warning dialog for changing linked concept project */}
      <Dialog
        open={showProjectChangeWarning}
        onOpenChange={setShowProjectChangeWarning}
      >
        <DialogContent>
          <DialogHeader>
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-amber-50">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
              <div className="flex-1 pt-1">
                <DialogTitle className="text-lg font-semibold text-gray-900">
                  Change Linked Concept Project?
                </DialogTitle>
                <DialogDescription className="mt-2 text-sm text-gray-600">
                  You are about to change the linked concept project.
                  <br />
                  <span className="block mt-2 font-semibold text-amber-700">
                    This will remove all concept associations from all functions
                    in this project!
                  </span>
                  <span className="block mt-2">
                    Are you sure you want to proceed?
                  </span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowProjectChangeWarning(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmProjectChange}
              className="w-full sm:w-auto"
            >
              Yes, Change Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title="Delete Function Project"
        description={`Are you sure you want to delete "${projectName}"? This action cannot be undone and will permanently remove all project data.`}
        confirmText="Delete Project"
        cancelText="Cancel"
        variant="destructive"
        loading={isDeleting}
      />
    </>
  );
};
