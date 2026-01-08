import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  BackButton,
  LoadingSpinner,
  ErrorState,
  CreatePhraseModal,
} from "@/components/ui";
import { ManagePhraseGroupsModal } from "@/components/ui/ManagePhraseGroupsModal";
import { ProjectHeader, SearchBar } from "@/components/Workspace";
import { SimplePhraseList } from "@/components/Workspace/SimplePhraseList";
import { PhraseEditorComponent } from "@/components/Workspace/PhraseEditor";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { Edit3 } from "lucide-react";
import api from "@/services/api";
import { toast } from "sonner";
import { usePhraseProject } from "@/hooks/phraseProjects";
import { usePhraseGroups } from "@/hooks/phraseGroups";
import { usePhraseFlags } from "@/hooks/phraseFlags";
import {
  useLanguagePhrase,
  useLanguagePhrases,
  useCreateLanguagePhrase,
} from "@/hooks/languagePhrases";
import { useExportPhraseProject } from "@/hooks/phraseProjects";
import { saveAs } from "file-saver";

const paramsSchema = z.object({ projectId: z.string().min(1) });
const searchSchema = z.object({ phraseId: z.string().optional() });

export const Route = createFileRoute("/phrase-projects/$projectId")({
  parseParams: (p) => paramsSchema.parse(p),
  validateSearch: (s) => searchSchema.parse(s),
  component: PhraseProjectDetailPage,
  loaderDeps: ({ search: { phraseId } }) => ({ phraseId }),
  loader: ({ params, context: { queryClient }, deps: { phraseId } }) => {
    const p1 = queryClient.ensureQueryData({
      queryKey: ["phraseProject", params.projectId],
      queryFn: () => api.phraseProjects.get(params.projectId),
    });
    if (phraseId) {
      const p2 = queryClient.ensureQueryData({
        queryKey: ["languagePhrase", phraseId],
        queryFn: () => api.languagePhrases.get(phraseId),
      });
      return Promise.all([p1, p2]);
    }
    return p1;
  },
});

function PhraseProjectDetailPage() {
  const { projectId } = Route.useParams();
  const { phraseId } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchGroupTerm, setSearchGroupTerm] = useState("");
  const [searchPhraseTerm, setSearchPhraseTerm] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<
    string | "ungrouped" | null
  >(null);
  const [showManageGroupsModal, setShowManageGroupsModal] = useState(false);
  const [showCreatePhraseModal, setShowCreatePhraseModal] = useState(false);
  const [viewMode, setViewMode] = useState<"groups" | "all">("groups");

  const {
    data: projectResult,
    isLoading,
    error,
    refetch,
  } = usePhraseProject(projectId);
  const { data: groupsResult, isLoading: isLoadingGroups } =
    usePhraseGroups(projectId);
  const { data: flagsResult } = usePhraseFlags(projectId);
  const { data: phrasesResult, isLoading: isLoadingPhrases } =
    useLanguagePhrases(projectId);
  const { data: selectedPhraseData, isLoading: isLoadingSelectedPhrase } =
    useLanguagePhrase(phraseId);

  const { mutateAsync: createPhraseAsync } = useCreateLanguagePhrase();
  const { mutateAsync: exportPhraseProjectAsync } = useExportPhraseProject();

  const project = projectResult?.data;
  const groups = useMemo(() => groupsResult?.data || [], [groupsResult?.data]);
  const flags = useMemo(() => flagsResult?.data || [], [flagsResult?.data]);
  const phrases = useMemo(
    () => phrasesResult?.data || [],
    [phrasesResult?.data]
  );

  const handleCreatePhrase = useCallback(
    async (data: { gloss: string; groupId: string | null }) => {
      try {
        const res = await createPhraseAsync({
          project_id: projectId,
          group_id: data.groupId,
          gloss: data.gloss,
          linked_words: [],
        });
        if (res.data) {
          navigate({
            to: "/phrase-projects/$projectId",
            params: { projectId },
            search: { phraseId: res.data.id },
          });
          toast.success("Phrase created successfully");
        }
      } catch (e) {
        toast.error("Failed to create phrase");
        throw e;
      }
    },
    [projectId, createPhraseAsync, navigate]
  );

  const handleExportProject = useCallback(async () => {
    if (!project) return;

    try {
      const exportData = await exportPhraseProjectAsync({ projectId });

      // Download as JSON
      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      saveAs(blob, `${project.name}-phrases-export.json`);
    } catch {
      toast.error("Failed to export project. Please try again.");
      return;
    }
  }, [exportPhraseProjectAsync, projectId, project]);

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
              to="/phrase-projects"
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Phrase Projects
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
            to="/phrase-projects"
            className="text-blue-600 hover:text-blue-700"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const totalPhrases = phrases.length;
  const donePhrases = phrases.filter((p) => {
    const flag = flags.find((f) => f.id === p.flag_id);
    return flag?.name === "DONE";
  }).length;
  const progressPercent = (donePhrases / totalPhrases) * 100;

  return (
    <div className="grid grid-cols-[350px_1fr] h-screen bg-background">
      <aside className="border-r border-border bg-card flex flex-col max-h-screen">
        <div className="p-4 space-y-4 border-b border-border">
          <BackButton className="mb-2" to="/phrase-projects">
            Back to Phrase Projects
          </BackButton>
          <ProjectHeader
            projectName={project.name}
            projectId={project.id}
            projectType="phrase"
            createdAt={project.created_at}
            updatedAt={project.updated_at}
            onExportProject={handleExportProject}
          />
        </div>

        {/* Project Progress Bar (all phrases) - place above SearchBar */}
        {totalPhrases > 0 && (
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-muted-foreground">Project Progress</span>
              <span className="font-medium">
                {donePhrases}/{totalPhrases} Done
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
          <SearchBar
            onSearchChange={
              viewMode === "groups" && selectedGroupId === null
                ? setSearchGroupTerm
                : setSearchPhraseTerm
            }
            debounceMs={0}
            placeholder={
              viewMode === "groups" && selectedGroupId === null
                ? "Search groups..."
                : "Search phrases..."
            }
          />
        </div>

        {isLoadingGroups || isLoadingPhrases ? (
          <div className="flex items-center justify-center h-full p-6">
            <LoadingSpinner />
          </div>
        ) : (
          <SimplePhraseList
            groups={groups}
            flags={flags}
            phrases={phrases}
            projectId={projectId}
            selectedPhraseId={phraseId}
            searchGroupTerm={searchGroupTerm}
            searchPhraseTerm={searchPhraseTerm}
            selectedGroupId={selectedGroupId}
            setSelectedGroupId={setSelectedGroupId}
            onAddGroup={() => setShowManageGroupsModal(true)}
            onAddPhrase={() => setShowCreatePhraseModal(true)}
            viewMode={viewMode}
            setViewMode={setViewMode}
          />
        )}
      </aside>

      <main>
        <div className="p-8 h-full">
          {phraseId ? (
            isLoadingSelectedPhrase ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <LoadingSpinner size="lg" />
                  <p className="mt-4 text-muted-foreground">
                    Loading phrase...
                  </p>
                </div>
              </div>
            ) : selectedPhraseData?.data ? (
              <PhraseEditorComponent
                key={phraseId}
                phraseId={phraseId}
                phrase={selectedPhraseData.data}
                setSelectedGroupId={setSelectedGroupId}
                groups={groups}
                flags={flags}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <ErrorState
                  title="Failed to load phrase"
                  description="Could not retrieve the details for the selected phrase. Please try again."
                  onRetry={() =>
                    queryClient.invalidateQueries({
                      queryKey: ["languagePhrase", phraseId],
                    })
                  }
                />
              </div>
            )
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <Edit3 className="mx-auto h-12 w-12" />
                <h3 className="mt-2 text-sm font-medium">Select a phrase</h3>
                <p className="mt-1 text-sm">
                  Choose a phrase from the list on the left to view or edit its
                  content.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      <ManagePhraseGroupsModal
        open={showManageGroupsModal}
        onOpenChange={setShowManageGroupsModal}
        projectId={projectId}
      />
      <CreatePhraseModal
        isOpen={showCreatePhraseModal}
        onClose={() => setShowCreatePhraseModal(false)}
        onSubmit={handleCreatePhrase}
        groups={groups}
        isLoading={false}
        initialGroupId={selectedGroupId}
      />
    </div>
  );
}
