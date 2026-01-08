import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  BackButton,
  LoadingSpinner,
  ErrorState,
  CreateConceptModal,
} from "@/components/ui";
import { ManageConceptGroupsModal } from "@/components/ui/ManageConceptGroupsModal";
import {
  ProjectHeader,
  SearchBar,
  SimpleConceptList,
} from "@/components/Workspace";
import { FlagFilterDropdown } from "@/components/Workspace/FunctionConceptAssociations";
import { ConceptEditorComponent } from "@/components/Workspace/ConceptEditor";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { Edit3 } from "lucide-react";
import {
  useConceptProject,
  useExportConceptProject,
} from "@/hooks/conceptProjects";
import { useConceptGroups } from "@/hooks/conceptGroups";
import { useConceptFlags } from "@/hooks/conceptFlags";
import {
  useLearningConcept,
  useLearningConcepts,
  useCreateLearningConcept,
} from "@/hooks/learningConcepts";
import api from "@/services/api";
import { toast } from "sonner";
import { saveAs } from "file-saver";

const conceptProjectParamsSchema = z.object({
  projectId: z.string().min(1),
});

const conceptProjectSearchSchema = z.object({
  conceptId: z.string().optional(),
});

export const Route = createFileRoute("/concept-projects/$projectId")({
  parseParams: (params) => conceptProjectParamsSchema.parse(params),
  validateSearch: (search) => conceptProjectSearchSchema.parse(search),
  component: ConceptProjectDetailPage,
  loaderDeps: ({ search: { conceptId } }) => ({ conceptId }),
  loader: ({ params, context: { queryClient }, deps: { conceptId } }) => {
    const p1 = queryClient.ensureQueryData({
      queryKey: ["conceptProject", params.projectId],
      queryFn: () => api.conceptProjects.get(params.projectId),
    });
    if (conceptId) {
      const p2 = queryClient.ensureQueryData({
        queryKey: ["learningConcept", conceptId],
        queryFn: () => api.learningConcepts.get(conceptId),
      });
      return Promise.all([p1, p2]);
    }
    return p1;
  },
});

function ConceptProjectDetailPage() {
  const { projectId } = Route.useParams();
  const { conceptId } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchGroupTerm, setSearchGroupTerm] = useState("");
  const [searchConceptTerm, setSearchConceptTerm] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<
    string | "ungrouped" | null
  >(null);
  const [flagSearch, setFlagSearch] = useState<string | null>(null);
  const [showCreateConceptModal, setShowCreateConceptModal] = useState(false);
  const [viewMode, setViewMode] = useState<"groups" | "all">("groups");

  // Reset flag search when switching groups
  const handleGroupChange = (groupId: string | "ungrouped" | null) => {
    setSelectedGroupId(groupId);
    setFlagSearch(null);
  };
  const [showManageGroupsModal, setShowManageGroupsModal] = useState(false);
  const [modalGroupId, setModalGroupId] = useState<string | "ungrouped" | null>(
    null
  );

  // Mutations for creating new concepts and groups
  const { mutateAsync: createConceptAsync, isPending: isCreatingConcept } =
    useCreateLearningConcept();

  const {
    data: projectResult,
    isLoading,
    error,
    refetch,
  } = useConceptProject(projectId);

  // Fetch concept groups for this project
  const { data: groupsResult, isLoading: isLoadingGroups } =
    useConceptGroups(projectId);

  // Fetch concept flags for this project
  const { data: flagsResult, isLoading: isLoadingFlags } =
    useConceptFlags(projectId);

  // Fetch learning concepts for this project
  const { data: conceptsResult, isLoading: isLoadingConcepts } =
    useLearningConcepts(projectId);

  // Fetch selected concept details when a concept is selected
  const { data: selectedConceptData, isLoading: isLoadingSelectedConcept } =
    useLearningConcept(conceptId);

  const handleCreateConcept = useCallback(
    async (data: {
      name: string;
      subtitle: string | null;
      short_description: string | null;
      prompt_context: string;
      groupId: string | null;
    }) => {
      try {
        const newConcept = await createConceptAsync({
          project_id: projectId,
          group_id: data.groupId,
          name: data.name,
          subtitle: data.subtitle,
          short_description: data.short_description,
          prompt_context: data.prompt_context,
        });

        // Navigate to the newly created concept
        if (newConcept.data) {
          navigate({
            to: "/concept-projects/$projectId",
            params: { projectId },
            search: { conceptId: newConcept.data.id },
            replace: false,
          });
          toast.success("Concept created successfully");
        }
      } catch (error) {
        console.error("Failed to create concept:", error);
        toast.error("Failed to create concept");
        throw error; // Re-throw to let modal handle the error state
      }
    },
    [projectId, createConceptAsync, navigate]
  );

  const project = projectResult?.data;
  const groups = useMemo(() => groupsResult?.data || [], [groupsResult?.data]);
  const concepts = useMemo(
    () => conceptsResult?.data || [],
    [conceptsResult?.data]
  );
  const flags = useMemo(() => flagsResult?.data || [], [flagsResult?.data]);

  const { mutateAsync: exportProjectAsync } = useExportConceptProject();

  const handleExportProject = useCallback(
    async (withFormatting: boolean = true) => {
      if (!project) return;
      try {
        const exportData = await exportProjectAsync({
          projectId,
          withFormatting,
        });

        const jsonString = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonString], { type: "application/json" });
        saveAs(blob, `${project.name}-concepts-export.json`);
      } catch (error) {
        console.error("Failed to export project:", error);
        toast.error("Failed to export project. Please try again.");
        return;
      }
    },
    [project, exportProjectAsync, projectId]
  );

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
              to="/concept-projects"
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Concept Projects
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
            to="/concept-projects"
            className="text-blue-600 hover:text-blue-700"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const totalConcepts = concepts.length;
  const doneConcepts = concepts.filter((c) => {
    const flag = flags.find((f) => f.id === c.flag_id);
    return flag?.name === "DONE";
  }).length;
  const progressPercent =
    totalConcepts > 0 ? (doneConcepts / totalConcepts) * 100 : 0;

  return (
    <div className="grid grid-cols-[350px_1fr] h-screen bg-background">
      {/* Sidebar */}
      <aside className="border-r border-border bg-card flex flex-col max-h-screen">
        <div className="p-4 space-y-4 border-b border-border">
          <BackButton className="mb-2" to="/concept-projects">
            Back to Concept Projects
          </BackButton>
          <ProjectHeader
            projectName={project.name}
            projectId={project.id}
            projectType="concept"
            system_prompt={project.system_prompt}
            createdAt={project.created_at}
            updatedAt={project.updated_at}
            onExportProject={handleExportProject}
          />
        </div>

        {/* Project Progress Bar (all concepts) - place above SearchBar */}
        {totalConcepts > 0 && (
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-muted-foreground">Project Progress</span>
              <span className="font-medium">
                {doneConcepts}/{totalConcepts} Done
              </span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-2 bg-green-500 rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <SearchBar
                onSearchChange={
                  viewMode === "groups" && selectedGroupId === null
                    ? setSearchGroupTerm
                    : setSearchConceptTerm
                }
                debounceMs={0}
                placeholder={
                  viewMode === "groups" && selectedGroupId === null
                    ? "Search groups..."
                    : "Search concepts..."
                }
              />
            </div>
            {(viewMode === "all" || selectedGroupId) && (
              <FlagFilterDropdown
                value={flagSearch}
                onChange={setFlagSearch}
                concepts={concepts.filter((c) => {
                  if (viewMode === "all") {
                    return true;
                  }
                  if (selectedGroupId === "ungrouped") {
                    return !c.group_id;
                  }
                  return c.group_id === selectedGroupId;
                })}
                allFlags={flags.map((f) => ({ id: f.id, name: f.name }))}
              />
            )}
          </div>
        </div>

        {isLoadingGroups || isLoadingFlags || isLoadingConcepts ? (
          <div className="flex items-center justify-center h-full p-6">
            <LoadingSpinner />
          </div>
        ) : (
          <SimpleConceptList
            groups={groups}
            concepts={concepts}
            flags={flags}
            searchGroupTerm={searchGroupTerm}
            searchConceptTerm={searchConceptTerm}
            selectedGroupId={selectedGroupId}
            setSelectedGroupId={handleGroupChange}
            flagSearch={flagSearch}
            setFlagSearch={setFlagSearch}
            onAddGroup={() => setShowManageGroupsModal(true)}
            onAddConcept={(groupId) => {
              setModalGroupId(groupId);
              setShowCreateConceptModal(true);
            }}
            viewMode={viewMode}
            setViewMode={setViewMode}
          />
        )}
      </aside>

      {/* Main Content */}
      <main>
        <div className="p-8 h-full">
          {conceptId ? (
            isLoadingSelectedConcept ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <LoadingSpinner size="lg" />
                  <p className="mt-4 text-muted-foreground">
                    Loading concept details...
                  </p>
                </div>
              </div>
            ) : selectedConceptData?.data ? (
              <ConceptEditorComponent
                key={conceptId}
                conceptId={conceptId}
                concept={selectedConceptData.data}
                setSelectedGroupId={setSelectedGroupId}
                groups={groups}
                flags={flags}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <ErrorState
                  title="Failed to load concept"
                  description="Could not retrieve the details for the selected concept. Please try again."
                  onRetry={() =>
                    queryClient.invalidateQueries({
                      queryKey: ["learningConcept", conceptId],
                    })
                  }
                />
              </div>
            )
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <Edit3 className="mx-auto h-12 w-12" />
                <h3 className="mt-2 text-sm font-medium">Select a concept</h3>
                <p className="mt-1 text-sm">
                  Choose a concept from the list on the left to view or edit its
                  content.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Create Concept Modal */}
      <CreateConceptModal
        isOpen={showCreateConceptModal}
        onClose={() => setShowCreateConceptModal(false)}
        onSubmit={handleCreateConcept}
        groups={groups}
        isLoading={isCreatingConcept}
        initialGroupId={modalGroupId}
      />
      <ManageConceptGroupsModal
        open={showManageGroupsModal}
        onOpenChange={setShowManageGroupsModal}
        projectId={projectId}
        projectType="concept"
      />
    </div>
  );
}
