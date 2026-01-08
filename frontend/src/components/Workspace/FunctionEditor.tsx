import { useCallback, useEffect, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import {
  useDeleteLanguageFunction,
  useLanguageFunction,
  useLanguageFunctionVersions,
  useSaveLanguageFunction,
} from "@/hooks/languageFunctions";
import { useFunctionProject } from "@/hooks/languageProjects";
import type {
  LanguageFunctionWithContentRead,
  FunctionVersionRead,
  EnrichedLearningConceptRead,
} from "@/types/api";
import {
  AlertCircle,
  Clock,
  Eye,
  History,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, Button, EditableField, LoadingSpinner } from "@/components/ui";
import { FunctionVersionHistorySidebar } from "./FunctionVersionHistorySidebar";
import { SaveVersionHistoryDialog } from "./SaveVersionHistoryDialog";
import { FunctionConceptAssociations } from "@/components/Workspace";
import { DeleteDialog } from "./DeleteDialog";
import { BlockerDialog } from "./BlockerDialog";
import { toast } from "sonner";

interface FunctionEditorProps {
  functionId: string;
  projectId: string;
  relatedConcepts: EnrichedLearningConceptRead[];
}

const FunctionEditor = ({
  functionId,
  projectId,
  relatedConcepts,
}: FunctionEditorProps) => {
  // Fetch function data
  const { data: functionResult, refetch: refetchFunction } =
    useLanguageFunction(functionId);

  // Fetch function project data
  const { data: functionProjectResult } = useFunctionProject(projectId);

  // Destructure function data
  const functionData = functionResult?.data;
  const functionProjectData = functionProjectResult?.data;

  // Fetch versions for displaying version content
  const { data: versionsResult } = useLanguageFunctionVersions(functionId);
  const versions = versionsResult?.data || [];

  // Mutation for saving function
  const {
    mutateAsync: saveFunctionAsync,
    isPending: isSavingFunction,
    isSuccess: isSaveFunctionSuccess,
    isError: isSaveFunctionError,
  } = useSaveLanguageFunction();

  // Mutation for deleting function
  const { mutateAsync: deleteFunctionAsync, isPending: isDeletingFunction } =
    useDeleteLanguageFunction();

  // State variables for function name and description
  const [functionName, setFunctionName] = useState(functionData?.name);
  const [functionDescription, setFunctionDescription] = useState(
    functionData?.description
  );

  // State variables for unsaved changes, last saved, version history open, selected version id, viewing version content, save confirmation dialog, and delete confirmation dialog
  const [lastSaved, setLastSaved] = useState(new Date());
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);
  const [viewingVersionContent, setViewingVersionContent] =
    useState<LanguageFunctionWithContentRead | null>(null);
  // State variable for selected version id
  const [selectedVersionId, setSelectedVersionId] = useState<
    number | undefined
  >(undefined);
  const [showSaveConfirmDialog, setShowSaveConfirmDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);

  // Get version content for title and description when viewing older versions
  const selectedVersion =
    viewingVersionContent !== null && selectedVersionId !== undefined
      ? versions.find(
          (v: FunctionVersionRead) => v.version_id === selectedVersionId
        )
      : null;

  // Check if viewing an old version
  const isViewingOldVersion = selectedVersionId !== undefined;

  // Display variables
  const displayName = isViewingOldVersion
    ? selectedVersion?.name ?? ""
    : functionName;
  const displayDescription = isViewingOldVersion
    ? selectedVersion?.description ?? ""
    : functionDescription;

  // Determine if we're in read-only mode
  const isReadOnlyMode = isVersionHistoryOpen;

  // Compute hasUnsavedChanges as a derived variable
  const hasUnsavedChanges: boolean = Boolean(
    !isReadOnlyMode &&
      functionData &&
      ((functionName ?? "") !== (functionData.name ?? "") ||
        (functionDescription ?? "") !== (functionData.description ?? ""))
  );

  // Reload the latest function data from the server
  const reloadLatestAndClose = useCallback(async () => {
    setIsVersionHistoryOpen(false);
    setSelectedVersionId(undefined);
    setViewingVersionContent(null);

    // Reload the latest content from server when closing
    try {
      const response = await refetchFunction();
      const latestFunction = response.data?.data;
      if (latestFunction) {
        setFunctionName(latestFunction.name || "");
        setFunctionDescription(latestFunction.description || "");
      }
    } catch (error) {
      console.error("Failed to reload latest function:", error);
    }
  }, [refetchFunction]);

  const handleVersionSelect = useCallback(
    (version: FunctionVersionRead) => {
      setSelectedVersionId(version.version_id);
      // Create a mock function object from the version data for viewing
      const versionFunction: LanguageFunctionWithContentRead = {
        id: functionId,
        name: version.name || "",
        description: version.description || "",
        version_id: version.version_id || 0,
        level_id: functionData?.level_id || "",
        level: functionData?.level || null,
        created_at: functionData?.created_at || "",
        updated_at: functionData?.updated_at || "",
        order_index: functionData?.order_index || 0,
      };
      setViewingVersionContent(versionFunction);
    },
    [functionData, functionId]
  );

  const handleVersionHistoryToggle = useCallback(() => {
    const newIsOpen = !isVersionHistoryOpen;
    if (newIsOpen) {
      // Check for unsaved changes before opening version history
      if (hasUnsavedChanges) {
        setShowSaveConfirmDialog(true);
        return;
      }
      setIsVersionHistoryOpen(true);
    } else {
      reloadLatestAndClose();
    }
  }, [isVersionHistoryOpen, hasUnsavedChanges, reloadLatestAndClose]);

  const handleRestoreVersion = useCallback(
    async (version: FunctionVersionRead) => {
      try {
        await saveFunctionAsync({
          functionId: functionId,
          data: {
            name: version.name,
            description: version.description,
          },
        });

        // Update local state with restored content
        // Prevent editor change handler from setting unsaved changes
        setFunctionName(version.name);
        setFunctionDescription(version.description);
        setViewingVersionContent(null);

        // Reset version selection to show latest version in sidebar
        // Add a small delay to allow the versions query to refetch and update
        setTimeout(() => {
          setSelectedVersionId(undefined);
        }, 100);

        toast.success(`Restored version ${version.version_id} as new version`);
      } catch (error) {
        console.error("Failed to restore version:", error);
        toast.error("Failed to restore version");
      }
    },
    [saveFunctionAsync, functionId]
  );

  // ========== Blocker ==========
  const { status, reset, proceed } = useBlocker({
    shouldBlockFn: () => hasUnsavedChanges,
    withResolver: true,
    enableBeforeUnload: () => hasUnsavedChanges,
  });

  // ========== Handle Save Function ==========
  const handleSaveFunction = useCallback(async () => {
    if (isSavingFunction) return; // Prevent duplicate saves

    try {
      await saveFunctionAsync({
        functionId: functionId,
        data: {
          name: functionName || "",
          description: functionDescription || "",
        },
      });

      setLastSaved(new Date());

      // If version history is open, reset selection so auto-select picks up the new latest version
      if (isVersionHistoryOpen) {
        setSelectedVersionId(undefined);
        setViewingVersionContent(null);
      }
    } catch (error) {
      console.error("Failed to save content", error);
    }
  }, [
    functionName,
    functionDescription,
    functionId,
    isSavingFunction,
    saveFunctionAsync,
    isVersionHistoryOpen,
  ]);

  // ========== Save Confirmation Dialog Handlers ==========
  const handleDiscardAndOpenVersionHistory = useCallback(() => {
    setShowSaveConfirmDialog(false);

    // Open version history
    setIsVersionHistoryOpen(true);
  }, []);

  const handleSaveAndOpenVersionHistory = useCallback(async () => {
    setShowSaveConfirmDialog(false);
    try {
      await handleSaveFunction();
      // After successful save, open version history
      setIsVersionHistoryOpen(true);

      setTimeout(() => {
        setSelectedVersionId(undefined);
      }, 100);
    } catch (error) {
      console.error("Failed to save before opening version history:", error);
    }
  }, [handleSaveFunction]);

  // ========== Keyboard Shortcuts ==========
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "s") {
        event.preventDefault();
        if (hasUnsavedChanges) {
          handleSaveFunction();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleSaveFunction, hasUnsavedChanges]);

  // ========== Class Names ==========
  const titleClassName =
    "text-lg md:text-2xl font-bold hover:bg-accent/50 rounded px-2 py-1 transition-colors truncate max-w-xl";

  const descriptionClassName =
    "w-full px-2 py-1 text-sm text-gray-600 border border-gray-300 rounded resize-none";

  // Helper function to get save status icon and text
  const getSaveStatusDisplay = () => {
    if (isSavingFunction) {
      return {
        icon: <LoadingSpinner size="sm" className="mr-1" />,
        text: "Saving...",
        variant: "secondary" as const,
      };
    }
    if (isSaveFunctionError) {
      return {
        icon: <AlertCircle className="h-3 w-3 mr-1 text-red-600" />,
        text: "Save Failed",
        variant: "destructive" as const,
      };
    }
    return null;
  };

  const statusDisplay = getSaveStatusDisplay();

  return (
    <div className="relative">
      <div
        className={cn(
          "flex flex-col space-y-4",
          isVersionHistoryOpen && "mr-80"
        )}
      >
        {/* Read-only mode banner */}
        {isReadOnlyMode && viewingVersionContent !== null && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center text-blue-800 text-sm">
                <Eye className="h-4 w-4 mr-2" />
                <span className="font-medium">
                  Viewing version {selectedVersionId} in read-only mode
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {/* Restore button for older versions */}
                {selectedVersionId !== undefined &&
                  versions.length > 0 &&
                  selectedVersionId !==
                    versions.sort(
                      (a, b) =>
                        new Date(b.created_at).getTime() -
                        new Date(a.created_at).getTime()
                    )[0]?.version_id && (
                    <Button
                      onClick={() => {
                        const selectedVersion = versions.find(
                          (v: FunctionVersionRead) =>
                            v.version_id === selectedVersionId
                        );
                        if (selectedVersion) {
                          handleRestoreVersion(selectedVersion);
                        }
                      }}
                      size="sm"
                      className="h-7 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore Version
                    </Button>
                  )}
                <Button
                  onClick={reloadLatestAndClose}
                  variant="outline"
                  size="sm"
                  className="h-7 text-blue-700 border-blue-300 hover:bg-blue-100"
                >
                  Exit View Mode
                </Button>
              </div>
            </div>
          </div>
        )}
        {/* Title field */}
        <div className="flex justify-between">
          <div className="flex items-center gap-3">
            <EditableField
              type="input"
              value={displayName || ""}
              onValueChange={(value) => {
                setFunctionName(value);
              }}
              element="h1"
              className={titleClassName}
              disabled={isReadOnlyMode}
              isReadOnly={isReadOnlyMode}
              placeholder="Function"
            />
          </div>
          <div className="flex items-center gap-3">
            {/* Version history button */}
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={handleVersionHistoryToggle}
            >
              <History className="h-4 w-4 mr-2" />
              {viewingVersionContent ? "Viewing Version" : "Version History"}
            </Button>

            {/* Save button */}
            <Button
              onClick={handleSaveFunction}
              disabled={
                isSavingFunction ||
                !hasUnsavedChanges ||
                !!viewingVersionContent
              }
              size="sm"
              className="h-8"
            >
              {isSavingFunction ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save
            </Button>

            {/* Unsaved changes indicator */}
            {hasUnsavedChanges && (
              <Badge variant="destructive" className="text-xs">
                <AlertCircle className="h-3 w-3 mr-1" />
                Unsaved
              </Badge>
            )}

            {statusDisplay && (
              <Badge variant={statusDisplay.variant} className="text-xs">
                {statusDisplay.icon}
                {statusDisplay.text}
              </Badge>
            )}

            {lastSaved && isSaveFunctionSuccess && !hasUnsavedChanges && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                Saved {lastSaved.toLocaleTimeString()}
              </Badge>
            )}
          </div>
        </div>

        {/* Description field */}
        <div className="mt-2 grid gap-2">
          <h3
            className="pl-2 font-semibold cursor-help text-sm md:text-base"
            title="A description of what this function does and its purpose in the curriculum."
          >
            Description
          </h3>
          <EditableField
            type="textarea"
            nullable={true}
            value={displayDescription || ""}
            onValueChange={(value) => {
              setFunctionDescription(value);
            }}
            className={descriptionClassName}
            placeholder="description"
            disabled={isReadOnlyMode}
            isReadOnly={isReadOnlyMode}
          />
        </div>

        {/* Associated Concepts */}
        {functionProjectData?.concept_project_id ? (
          <div
            className={
              viewingVersionContent ? "opacity-50 pointer-events-none" : ""
            }
          >
            <FunctionConceptAssociations
              functionId={functionId}
              conceptProjectId={functionProjectData?.concept_project_id || ""}
              relatedConcepts={relatedConcepts}
              functionProjectId={projectId}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-muted-foreground text-xs border rounded-md bg-muted/50">
            <span>
              No associated Concept Project. Cannot manage concept associations
              for this function.
            </span>
          </div>
        )}

        <div className="mt-1 pt-4 border-t flex justify-end">
          <Button
            variant="destructive"
            className="bg-black hover:bg-gray-800 text-white"
            onClick={() => setShowDeleteConfirmDialog(true)}
            disabled={isDeletingFunction}
          >
            {isDeletingFunction ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Delete Function
          </Button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
        onDelete={() => deleteFunctionAsync(functionId)}
        loading={isDeletingFunction}
        deleteAsync={() => deleteFunctionAsync(functionId)}
        description="This action cannot be undone. This will permanently delete the function and all of its versions."
        type="function"
        projectId={projectId}
      />

      {/* Blocker Confirmation Dialog */}
      <BlockerDialog
        open={status === "blocked"}
        onStay={reset ?? (() => {})}
        onLeave={proceed ?? (() => {})}
      />

      {/* Function Version History Sidebar */}
      {isVersionHistoryOpen && (
        <FunctionVersionHistorySidebar
          functionId={functionId}
          onClose={reloadLatestAndClose}
          onSelectVersion={handleVersionSelect}
          selectedVersionId={selectedVersionId}
        />
      )}

      {/* Save Confirmation Dialog for Version History */}
      <SaveVersionHistoryDialog
        open={showSaveConfirmDialog}
        setOpen={setShowSaveConfirmDialog}
        isSaving={isSavingFunction}
        onSave={handleSaveAndOpenVersionHistory}
        onDiscard={handleDiscardAndOpenVersionHistory}
      />
    </div>
  );
};

export default FunctionEditor;
