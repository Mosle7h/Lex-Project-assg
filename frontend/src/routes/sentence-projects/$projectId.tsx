import { useState, useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { BackButton, LoadingSpinner, ErrorState } from "@/components/ui";
import {
  ProjectHeader,
  SearchBar,
  SimpleSentenceList,
  SentenceEditor,
  AdvancedSentenceSearch,
} from "@/components/Workspace";
import { SentenceFlagFilterDropdown } from "@/components/Workspace";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { MessageSquare } from "lucide-react";
import {
  useSentenceProject,
  useExportSentenceProject,
} from "@/hooks/sentenceProjects";
import { useSentenceFlags } from "@/hooks/sentenceFlags";
import {
  useSentencesMinimal,
  useSentence,
  useSentenceSearch,
  useSentencesWithUnmatchedLexemes,
} from "@/hooks/sentences";
import type { SentenceSearchFilters } from "@/types/api";
import api from "@/services/api";
import { toast } from "sonner";
import { saveAs } from "file-saver";

const sentenceProjectParamsSchema = z.object({
  projectId: z.string().min(1),
});

const sentenceProjectSearchSchema = z.object({
  sentenceId: z.string().optional(),
});

export const Route = createFileRoute("/sentence-projects/$projectId")({
  parseParams: (params) => sentenceProjectParamsSchema.parse(params),
  validateSearch: (search) => sentenceProjectSearchSchema.parse(search),
  component: SentenceProjectDetailPage,
  loaderDeps: ({ search: { sentenceId } }) => ({ sentenceId }),
  loader: ({ params, context: { queryClient }, deps: { sentenceId } }) => {
    const p1 = queryClient.ensureQueryData({
      queryKey: ["sentenceProject", params.projectId],
      queryFn: () => api.sentenceProjects.get(params.projectId),
    });
    if (sentenceId) {
      const p2 = queryClient.ensureQueryData({
        queryKey: ["sentence", sentenceId],
        queryFn: () => api.sentences.get(sentenceId),
      });
      return Promise.all([p1, p2]);
    }
    return p1;
  },
});

function SentenceProjectDetailPage() {
  const { projectId } = Route.useParams();
  const { sentenceId } = Route.useSearch();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [flagSearch, setFlagSearch] = useState<string | null>(null);
  const [filters, setFilters] = useState<SentenceSearchFilters>({});
  const [lastSearchFilters, setLastSearchFilters] =
    useState<SentenceSearchFilters>({});
  const [showOnlyMismatched, setShowOnlyMismatched] = useState<boolean>(false);

  const {
    data: projectResult,
    isLoading,
    error,
    refetch,
  } = useSentenceProject(projectId);

  // Fetch sentence flags for this project
  const { data: flagsResult, isLoading: isLoadingFlags } =
    useSentenceFlags(projectId);

  // Fetch sentences for this project
  const { data: sentencesResult, isLoading: isLoadingSentences } =
    useSentencesMinimal(projectId);

  // Fetch selected sentence details when a sentence is selected
  const { data: selectedSentenceData, isLoading: isLoadingSelectedSentence } =
    useSentence(sentenceId);

  // Fetch sentences with unmatched lexemes for mismatch warning
  const { data: unmatchedLexemesResult } =
    useSentencesWithUnmatchedLexemes(projectId);

  const { mutateAsync: exportProjectAsync } = useExportSentenceProject();

  const handleExportProject = useCallback(async () => {
    if (!projectResult?.data) return;
    try {
      const data = await exportProjectAsync(projectId);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      saveAs(blob, `${projectResult.data.name}-sentences-export.json`);
    } catch (error) {
      console.error("Failed to export project:", error);
      toast.error("Failed to export project. Please try again.");
      return;
    }
  }, [projectResult?.data, projectId, exportProjectAsync]);

  const project = projectResult?.data;
  const flags = flagsResult?.data || [];
  const sentences = sentencesResult?.data || [];
  const unmatchedLexemeCount = unmatchedLexemesResult?.data?.length || 0;
  const effectiveShowOnlyMismatched =
    showOnlyMismatched && unmatchedLexemeCount > 0;

  const {
    mutateAsync: searchAsync,
    data: searchIds,
    isPending,
    isSuccess: searchSuccess,
  } = useSentenceSearch(projectId);

  // Derive hasPerformedSearch from existing state instead of managing it separately
  const hasPerformedSearch = Object.values(lastSearchFilters).some(
    (v) => v && v.trim() !== ""
  );

  // Handle search execution
  const handleSearch = useCallback(
    async (customFilters?: SentenceSearchFilters) => {
      const filtersToUse = customFilters || filters;

      if (Object.values(filtersToUse).every((v) => !v || v.trim() === "")) {
        // If no filters, clear search results
        await searchAsync({});
        setLastSearchFilters({});
        return;
      }

      try {
        await searchAsync(filtersToUse);
        setLastSearchFilters(filtersToUse); // Store the filters that were actually used
      } catch (error) {
        console.error("Search failed:", error);
      }
    },
    [filters, searchAsync]
  );

  // Handle clearing search filters and results
  const handleClearSearch = useCallback(() => {
    setFilters({});
    setLastSearchFilters({});
  }, []);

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
              to="/sentence-projects"
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Sentence Projects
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
            to="/sentence-projects"
            className="text-blue-600 hover:text-blue-700"
          >
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const totalSentences = sentences.length;
  const doneSentences = sentences.filter((s) => {
    const flag = flags.find((f) => f.id === s.flag_id);
    return flag?.name === "DONE";
  }).length;
  const progressPercent =
    totalSentences > 0 ? (doneSentences / totalSentences) * 100 : 0;

  return (
    <div className="grid grid-cols-[350px_1fr] h-screen bg-background">
      {/* Sidebar */}
      <aside className="border-r border-border bg-card flex flex-col max-h-screen">
        <div className="p-4 space-y-4 border-b border-border">
          <BackButton className="mb-2" to="/sentence-projects">
            Back to Sentence Projects
          </BackButton>
          <ProjectHeader
            projectName={project.name}
            projectId={project.id}
            projectType="sentence"
            createdAt={project.created_at}
            updatedAt={project.updated_at}
            onExportProject={handleExportProject}
          />
        </div>

        {/* Project Progress Bar */}
        {totalSentences > 0 && (
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-muted-foreground">Project Progress</span>
              <span className="font-medium">
                {doneSentences}/{totalSentences} Done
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
                onSearchChange={setSearchTerm}
                debounceMs={0}
                placeholder="Search sentences..."
              />
            </div>
            <SentenceFlagFilterDropdown
              value={flagSearch}
              onChange={setFlagSearch}
              sentences={sentences}
              allFlags={flags.map((f) => ({ id: f.id, name: f.name }))}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <AdvancedSentenceSearch
              filters={filters}
              lastSearchFilters={lastSearchFilters}
              onFiltersChange={setFilters}
              onSearch={handleSearch}
              onClear={handleClearSearch}
              isSearching={isPending}
              hasSearched={hasPerformedSearch}
              showOnlyMismatched={effectiveShowOnlyMismatched}
              unmatchedLexemeCount={unmatchedLexemeCount}
              onToggleMismatched={() =>
                setShowOnlyMismatched(!showOnlyMismatched)
              }
              className="flex-1 min-w-0"
            />
          </div>
        </div>

        {isLoadingFlags || isLoadingSentences ? (
          <div className="flex items-center justify-center h-full p-6">
            <LoadingSpinner />
          </div>
        ) : (
          <SimpleSentenceList
            sentences={sentences}
            flags={flags}
            searchTerm={searchTerm}
            flagSearch={flagSearch}
            restrictToIds={(() => {
              const mismatchIds = unmatchedLexemesResult?.data || [];
              const hasSearch =
                hasPerformedSearch && searchSuccess && Array.isArray(searchIds);

              // When both mismatch filter and advanced search are active, intersect the two
              if (effectiveShowOnlyMismatched && hasSearch) {
                const allow = new Set(mismatchIds);
                return (searchIds as string[]).filter((id) => allow.has(id));
              }

              // Only mismatches
              if (effectiveShowOnlyMismatched) {
                return mismatchIds;
              }

              // Only advanced search
              if (hasSearch) {
                return searchIds as string[];
              }

              // No restrictions
              return null;
            })()}
            hasAdvancedSearch={hasPerformedSearch}
            isSearching={isPending}
            mismatchedSentenceIds={new Set(unmatchedLexemesResult?.data || [])}
          />
        )}
      </aside>

      {/* Main Content */}
      <main>
        <div className="p-8 h-full">
          {sentenceId ? (
            isLoadingSelectedSentence ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <LoadingSpinner size="lg" />
                  <p className="mt-4 text-muted-foreground">
                    Loading sentence details...
                  </p>
                </div>
              </div>
            ) : selectedSentenceData?.data ? (
              <SentenceEditor
                key={sentenceId}
                sentenceId={sentenceId}
                sentence={selectedSentenceData.data}
                flags={flags}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <ErrorState
                  title="Failed to load sentence"
                  description="Could not retrieve the details for the selected sentence. Please try again."
                  onRetry={() =>
                    queryClient.invalidateQueries({
                      queryKey: ["sentence", sentenceId],
                    })
                  }
                />
              </div>
            )
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <div
                className={cn(
                  designTokens.typography.body,
                  "text-muted-foreground mb-2"
                )}
              >
                Select a sentence
              </div>
              <div
                className={cn(
                  designTokens.typography.caption,
                  "text-muted-foreground"
                )}
              >
                Choose a sentence from the list on the left to view its details
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
