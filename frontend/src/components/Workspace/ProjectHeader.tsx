import React, { useState, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Download,
  Edit,
  MoreVertical,
  FileText,
  Settings,
  Flag,
  LayoutGrid,
  Upload,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ManageConceptGroupsModal,
  ManageConceptFlagsModal,
  ManagePhraseFlagsModal,
  ManagePhraseGroupsModal,
  ManageSentenceFlagsModal,
  ManageFunctionLevelsModal,
} from "@/components/ui";
import {
  EditConceptProjectModal,
  EditFunctionProjectModal,
  EditPhraseProjectModal,
  EditSentenceProjectModal,
} from "@/components/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { designTokens, layoutPatterns } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { useBulkUpdateJson, useConceptProject } from "@/hooks/conceptProjects";
import { useBulkUpdatePhrasesJson } from "@/hooks/phraseProjects";
import { useImportSentences } from "@/hooks/sentenceProjects";

interface ProjectHeaderProps {
  projectName: string;
  projectId: string;
  projectType: "concept" | "function" | "phrase" | "sentence";
  system_prompt?: string | null;
  concept_project_id?: string | null;
  createdAt: string;
  updatedAt: string;
  className?: string;
  onExportProject: (withFormatting?: boolean) => void;
}

export const ProjectHeader: React.FC<ProjectHeaderProps> = ({
  projectName,
  projectId,
  projectType,
  system_prompt,
  concept_project_id,
  createdAt,
  updatedAt,
  className,
  onExportProject,
}) => {
  const isConceptProject = projectType === "concept";
  const isFunctionProject = projectType === "function";
  const isPhraseProject = projectType === "phrase";
  const isSentenceProject = projectType === "sentence";

  const [isManageGroupsModalOpen, setIsManageGroupsModalOpen] = useState(false);
  const [isManageFlagsModalOpen, setIsManageFlagsModalOpen] = useState(false);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
  const [isManageFunctionLevelsModalOpen, setIsManageFunctionLevelsModalOpen] =
    useState(false);
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: conceptProject } = useConceptProject(concept_project_id || "");
  const { mutateAsync: bulkUpdateJsonAsync } = useBulkUpdateJson();
  const { mutateAsync: bulkUpdatePhraseJsonAsync } = useBulkUpdatePhrasesJson();
  const { mutateAsync: importSentencesAsync } = useImportSentences();

  const handleDeleteSuccess = () => {
    navigate({
      to: isConceptProject
        ? "/concept-projects"
        : isFunctionProject
        ? "/function-projects"
        : isPhraseProject
        ? "/phrase-projects"
        : "/sentence-projects",
    });
  };

  // Handler for file input change
  const handleBulkUpdateFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      // Reset the input so the same file can be selected again if needed
      e.target.value = "";

      await (isPhraseProject ? bulkUpdatePhraseJsonAsync : bulkUpdateJsonAsync)(
        {
          projectId,
          file,
        }
      );
    }
  };

  const handleImportSentencesFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      await importSentencesAsync({ projectId, file });
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Project Title and Badge */}
      <div className={cn(layoutPatterns.between, "items-start")}>
        <div className="space-y-2">
          <div className={cn(layoutPatterns.inline.sm, "items-center")}>
            <h1
              className={cn(
                designTokens.typography.heading1,
                "text-foreground"
              )}
            >
              {projectName}
            </h1>
            <Badge
              variant="outline"
              className={
                projectType === "concept"
                  ? "bg-blue-50 text-blue-700 border-blue-200"
                  : projectType === "function"
                  ? "bg-green-50 text-green-700 border-green-200"
                  : projectType === "phrase"
                  ? "bg-purple-50 text-purple-700 border-purple-200"
                  : "bg-orange-50 text-orange-700 border-orange-200"
              }
            >
              <FileText className="h-3 w-3 mr-1" />
              {projectType === "concept"
                ? "Concept Project"
                : projectType === "function"
                ? "Function Project"
                : projectType === "phrase"
                ? "Phrase Project"
                : "Sentence Project"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span
                className={cn(
                  designTokens.typography.caption,
                  "text-muted-foreground"
                )}
              >
                Created: {new Date(createdAt).toLocaleDateString()}
              </span>
            </div>
            <div>
              <span
                className={cn(
                  designTokens.typography.caption,
                  "text-muted-foreground"
                )}
              >
                Updated: {new Date(updatedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {isFunctionProject && (
        <div>
          <span
            className={cn(
              designTokens.typography.caption,
              "text-muted-foreground text-sm"
            )}
          >
            Linked Concept Project:{" "}
            {concept_project_id ? conceptProject?.data?.name : "N/A"}
          </span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 w-full items-center justify-center">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsEditProjectModalOpen(true)}
          className="hover:text-foreground flex-1 justify-center"
        >
          <div className="flex items-center">
            <Edit className="h-4 w-4 mr-3 flex-shrink-0" />
            <span>Edit Project</span>
          </div>
        </Button>

        {/* Compact dropdown for secondary actions */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="justify-center px-2 flex-shrink-0"
            >
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {isConceptProject && (
              <DropdownMenuItem
                onClick={() => setIsManageGroupsModalOpen(true)}
              >
                <LayoutGrid className="h-4 w-4 mr-2" /> Manage Concept Groups
              </DropdownMenuItem>
            )}
            {isConceptProject && (
              <DropdownMenuItem onClick={() => setIsManageFlagsModalOpen(true)}>
                <Flag className="h-4 w-4 mr-2" /> Manage Concept Flags
              </DropdownMenuItem>
            )}

            {isPhraseProject && (
              <DropdownMenuItem
                onClick={() => setIsManageGroupsModalOpen(true)}
              >
                <LayoutGrid className="h-4 w-4 mr-2" /> Manage Phrase Groups
              </DropdownMenuItem>
            )}

            {isPhraseProject && (
              <DropdownMenuItem onClick={() => setIsManageFlagsModalOpen(true)}>
                <Flag className="h-4 w-4 mr-2" /> Manage Phrase Flags
              </DropdownMenuItem>
            )}

            {isFunctionProject && (
              <DropdownMenuItem
                onClick={() => setIsManageFunctionLevelsModalOpen(true)}
              >
                <Settings className="h-4 w-4 mr-2" /> Manage Function Levels
              </DropdownMenuItem>
            )}
            {isSentenceProject && (
              <DropdownMenuItem onClick={() => setIsManageFlagsModalOpen(true)}>
                <Flag className="h-4 w-4 mr-2" /> Manage Sentence Flags
              </DropdownMenuItem>
            )}
            {(isConceptProject || isPhraseProject) && (
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" /> Bulk Update from JSON
              </DropdownMenuItem>
            )}
            {isSentenceProject && (
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" /> Import from JSON
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onExportProject()}>
              <Download className="h-4 w-4 mr-2" /> Export to JSON
            </DropdownMenuItem>
            {isConceptProject && (
              <DropdownMenuItem onClick={() => onExportProject(false)}>
                <Download className="h-4 w-4 mr-2" /> Export to JSON (no
                formatting)
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {/* Hidden file input for bulk update */}
        {(isConceptProject || isPhraseProject) && (
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            onChange={handleBulkUpdateFileChange}
          />
        )}
        {isSentenceProject && (
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            onChange={handleImportSentencesFileChange}
          />
        )}
      </div>

      {isConceptProject && (
        <ManageConceptGroupsModal
          open={isManageGroupsModalOpen}
          projectType="concept"
          onOpenChange={setIsManageGroupsModalOpen}
          projectId={projectId}
        />
      )}

      {isConceptProject && (
        <ManageConceptFlagsModal
          open={isManageFlagsModalOpen}
          projectType="concept"
          onOpenChange={setIsManageFlagsModalOpen}
          projectId={projectId}
        />
      )}

      {isPhraseProject && (
        <ManagePhraseGroupsModal
          open={isManageGroupsModalOpen}
          onOpenChange={setIsManageGroupsModalOpen}
          projectId={projectId}
        />
      )}

      {isPhraseProject && (
        <ManagePhraseFlagsModal
          open={isManageFlagsModalOpen}
          onOpenChange={setIsManageFlagsModalOpen}
          projectId={projectId}
        />
      )}

      {isFunctionProject && (
        <ManageFunctionLevelsModal
          open={isManageFunctionLevelsModalOpen}
          onOpenChange={setIsManageFunctionLevelsModalOpen}
          projectId={projectId}
        />
      )}

      {isSentenceProject && (
        <ManageSentenceFlagsModal
          open={isManageFlagsModalOpen}
          onOpenChange={setIsManageFlagsModalOpen}
          projectId={projectId}
        />
      )}

      {isConceptProject ? (
        <EditConceptProjectModal
          projectId={projectId}
          projectName={projectName}
          system_prompt={system_prompt}
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          onDeleteSuccess={handleDeleteSuccess}
        />
      ) : isFunctionProject ? (
        <EditFunctionProjectModal
          projectId={projectId}
          projectName={projectName}
          concept_project_id={concept_project_id}
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          onDeleteSuccess={handleDeleteSuccess}
        />
      ) : isPhraseProject ? (
        <EditPhraseProjectModal
          projectId={projectId}
          projectName={projectName}
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          onDeleteSuccess={handleDeleteSuccess}
        />
      ) : isSentenceProject ? (
        <EditSentenceProjectModal
          projectId={projectId}
          projectName={projectName}
          isOpen={isEditProjectModalOpen}
          onClose={() => setIsEditProjectModalOpen(false)}
          onDeleteSuccess={handleDeleteSuccess}
        />
      ) : (
        <div>Unknown project type</div>
      )}
    </div>
  );
};
