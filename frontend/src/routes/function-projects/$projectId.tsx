import { useEffect, useState, useCallback, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import api from "@/services/api";
import { BackButton, LoadingSpinner, ErrorState } from "@/components/ui";
import { SearchBar } from "@/components/Workspace";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { Edit3 } from "lucide-react";
import { ProjectHeader } from "@/components/Workspace/ProjectHeader";
import { LevelList } from "@/components/Workspace";
import {
  type FunctionFormData,
  CreateFunctionModal,
} from "@/components/ui/CreateFunctionModal";
import {
  type LevelFormData,
  CreateLevelModal,
} from "@/components/ui/CreateLevelModal";
import {
  useCreateFunctionLevel,
  useFunctionLevels,
} from "@/hooks/functionLevels";
import { toast } from "sonner";
import {
  useCreateLanguageFunction,
  useLanguageFunction,
  useRelatedConcepts,
} from "@/hooks/languageFunctions";
import FunctionEditor from "@/components/Workspace/FunctionEditor";
import {
  useExportLanguageProject,
  useFunctionProject,
} from "@/hooks/languageProjects";
import { saveAs } from "file-saver";

const functionProjectParamsSchema = z.object({
  projectId: z.string().min(1),
});

const functionProjectSearchSchema = z.object({
  functionId: z.string().optional(),
});

export const Route = createFileRoute("/function-projects/$projectId")({
  parseParams: (params) => functionProjectParamsSchema.parse(params),
  validateSearch: (search) => functionProjectSearchSchema.parse(search),
  component: FunctionProjectDetailPage,
  loader: ({ params, context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["functionProject", params.projectId],
      queryFn: () => api.functionProjects.get(params.projectId),
    }),
});

function FunctionProjectDetailPage() {
  const { projectId } = Route.useParams();
  const { functionId } = Route.useSearch();
  const queryClient = useQueryClient();
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
  const [selectedFunctionId, setSelectedFunctionId] = useState<string>(
    functionId || ""
  );

  // Sync URL functionId with local state on mount and URL changes
  useEffect(() => {
    if (functionId && functionId !== selectedFunctionId) {
      setSelectedFunctionId(functionId);
    } else if (!functionId && selectedFunctionId) {
      setSelectedFunctionId("");
    }
  }, [functionId, selectedFunctionId]);

  const [levelSearchTerm, setLevelSearchTerm] = useState("");
  const [functionSearchTerm, setFunctionSearchTerm] = useState("");
  const [showCreateLevelModal, setShowCreateLevelModal] = useState(false);
  const [showCreateFunctionModal, setShowCreateFunctionModal] = useState(false);

  const {
    data: projectResult,
    isLoading,
    error,
    refetch,
  } = useFunctionProject(projectId);

  const { data: levelsResult, isLoading: isLoadingLevels } =
    useFunctionLevels(projectId);

  const { mutateAsync: createLevelAsync, isPending: isCreatingLevel } =
    useCreateFunctionLevel();

  const handleCreateLevel = useCallback(
    async (values: LevelFormData) => {
      try {
        await createLevelAsync({
          project_id: projectId,
          name: values.name,
          description: values.description,
        });
        toast.success("Level created successfully");
        setShowCreateLevelModal(false);
      } catch (error) {
        console.error("Failed to create level:", error);
        toast.error("Failed to create level. Please try again.");
      }
    },
    [createLevelAsync, projectId, setShowCreateLevelModal]
  );

  const { mutateAsync: createFunctionAsync, isPending: isCreatingFunction } =
    useCreateLanguageFunction();

  const handleCreateFunction = useCallback(
    async (values: FunctionFormData) => {
      try {
        await createFunctionAsync({
          level_id: selectedLevelId || "",
          name: values.name,
          description: values.description,
        });
        toast.success("Function created successfully");
        setShowCreateFunctionModal(false);
      } catch (error) {
        console.error("Failed to create function:", error);
        toast.error("Failed to create function. Please try again.");
      }
    },
    [createFunctionAsync, setShowCreateFunctionModal, selectedLevelId]
  );

  const { data: functionResult, isLoading: isLoadingSelectedFunction } =
    useLanguageFunction(selectedFunctionId);

  const { data: relatedConceptsData } = useRelatedConcepts(selectedFunctionId);

  const project = projectResult?.data;
  const functionData = functionResult?.data;

  const relatedConcepts = useMemo(
    () => relatedConceptsData?.data || [],
    [relatedConceptsData?.data]
  );

  const levels = useMemo(() => levelsResult?.data || [], [levelsResult?.data]);

  const { mutateAsync: exportProjectAsync } = useExportLanguageProject();

  const handleExportProject = useCallback(async () => {
    if (!project) return;

    try {
      const exportData = await exportProjectAsync(projectId);

      // Download as JSON
      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      saveAs(blob, `${project.name}-functions-export.json`);
    } catch (error) {
      console.error("Failed to export project:", error);
      toast.error("Failed to export project. Please try again.");
      return;
    }
  }, [exportProjectAsync, projectId, project]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p
            className={cn(
              "mt-4",
              designTokens.typography.body,
              "text-muted-foreground"
            )}
          >
            Loading project details...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ErrorState
            title="Error loading project"
            description={error.message}
            onRetry={() => refetch()}
          />
          <div className="mt-4">
            <Link
              to="/function-projects"
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Function Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p
            className={cn(
              designTokens.typography.heading2,
              "text-muted-foreground mb-4"
            )}
          >
            Project not found
          </p>
          <Link
            to="/function-projects"
            className="text-blue-600 hover:text-blue-700"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[350px_1fr] h-screen bg-background">
      {/* Sidebar */}
      <aside className="border-r border-border bg-card flex flex-col max-h-screen">
        <div className="p-4 space-y-4 border-b border-border">
          <BackButton className="mb-2" to="/function-projects">
            Back to Function Projects
          </BackButton>
          <ProjectHeader
            projectName={project.name}
            projectId={project.id}
            projectType="function"
            concept_project_id={project.concept_project_id}
            createdAt={project.created_at}
            updatedAt={project.updated_at}
            onExportProject={handleExportProject}
          />
        </div>
        <div className="p-4 border-b border-border">
          <SearchBar
            onSearchChange={
              selectedLevelId ? setFunctionSearchTerm : setLevelSearchTerm
            }
            debounceMs={0} // 300
            placeholder={
              selectedLevelId ? "Search functions..." : "Search levels..."
            }
          />
        </div>
        {isLoadingLevels ? (
          <div className="flex items-center justify-center h-full p-6">
            <LoadingSpinner />
          </div>
        ) : (
          <LevelList
            levels={levels}
            searchLevelTerm={levelSearchTerm}
            searchFunctionTerm={functionSearchTerm}
            selectedLevelId={selectedLevelId}
            setSelectedLevelId={setSelectedLevelId}
            onAddFunction={(levelId) => {
              setShowCreateFunctionModal(true);
              setSelectedLevelId(levelId);
            }}
            onAddLevel={() => setShowCreateLevelModal(true)}
          />
        )}
      </aside>

      <main>
        <div className="p-8 h-full">
          {/* Editor Pane */}
          {selectedFunctionId ? (
            <div className="h-full">
              {isLoadingSelectedFunction ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <LoadingSpinner size="lg" />
                    <p className="mt-4 text-muted-foreground">
                      Loading function details...
                    </p>
                  </div>
                </div>
              ) : functionData ? (
                <FunctionEditor
                  key={selectedFunctionId}
                  functionId={selectedFunctionId}
                  projectId={projectId}
                  relatedConcepts={relatedConcepts}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <ErrorState
                    title="Failed to load function"
                    description="Could not retrieve the details for the selected function. Please try again."
                    onRetry={() =>
                      queryClient.invalidateQueries({
                        queryKey: ["languageFunction", selectedFunctionId],
                      })
                    }
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <Edit3 className="mx-auto h-12 w-12" />
                <h3 className="mt-2 text-sm font-medium">Select a function</h3>
                <p className="mt-1 text-sm">
                  Choose a function from the list on the left to view or edit
                  its details.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
      <CreateLevelModal
        isOpen={showCreateLevelModal}
        onClose={() => setShowCreateLevelModal(false)}
        onSubmit={handleCreateLevel}
        isLoading={isCreatingLevel}
      />
      <CreateFunctionModal
        isOpen={showCreateFunctionModal}
        onClose={() => setShowCreateFunctionModal(false)}
        onSubmit={handleCreateFunction}
        isLoading={isCreatingFunction}
      />
    </div>
  );
}
