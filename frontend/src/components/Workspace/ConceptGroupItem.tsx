import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type {
  ConceptGroupRead,
  EnrichedLearningConceptRead,
} from "@/types/api";
import { designTokens, layoutPatterns } from "@/lib/design-system";
import { cn } from "@/lib/utils";

interface ConceptGroupItemProps {
  group: ConceptGroupRead;
  concepts: EnrichedLearningConceptRead[];
  isExpanded?: boolean;
  onToggleExpanded?: (groupId: string) => void;
  onSelectConcept?: (conceptId: string | null) => void;
  onAddConcept?: (groupId: string) => void;
  selectedConceptId?: string;
  searchTerm?: string;
  className?: string;
}

export const ConceptGroupItem: React.FC<ConceptGroupItemProps> = ({
  group,
  concepts,
  isExpanded = false,
  onToggleExpanded,
  onSelectConcept,
  onAddConcept,
  selectedConceptId,
  searchTerm = "",
  className,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  // Filter concepts that belong to this group and match search term
  const groupConcepts = concepts.filter((concept) => {
    const belongsToGroup = concept.group_id === group.id;
    const matchesSearch =
      searchTerm === "" ||
      concept.name.toLowerCase().includes(searchTerm.toLowerCase());
    return belongsToGroup && matchesSearch;
  });

  const handleToggle = () => {
    if (onToggleExpanded) {
      onToggleExpanded(group.id);
    }
  };

  const handleAddConcept = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddConcept) {
      onAddConcept(group.id);
    }
  };

  const handleSelectConcept = (conceptId: string | null) => {
    if (onSelectConcept) {
      onSelectConcept(conceptId);
    }
  };

  // Don't render if no concepts match search
  if (searchTerm && groupConcepts.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-1", className)}>
      {/* Group Header */}
      <div
        className={cn(
          "flex items-center justify-between p-2 rounded-md cursor-pointer",
          "hover:bg-muted/50 transition-colors",
          "group"
        )}
        onClick={handleToggle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className={cn(layoutPatterns.inline.sm, "items-center flex-1")}>
          {/* Expand/Collapse Icon */}
          <Button
            variant="ghost"
            size="icon"
            className="h-4 w-4 p-0 text-muted-foreground hover:text-foreground"
            onClick={(e) => {
              e.stopPropagation();
              handleToggle();
            }}
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </Button>

          {/* Folder Icon */}
          {isExpanded ? (
            <FolderOpen className="h-4 w-4 text-blue-600" />
          ) : (
            <Folder className="h-4 w-4 text-blue-500" />
          )}

          {/* Group Name */}
          <span
            className={cn(
              designTokens.typography.body,
              "text-foreground font-medium"
            )}
          >
            {group.name}
          </span>

          {/* Concept Count Badge */}
          <Badge variant="secondary" className="text-xs">
            {groupConcepts.length}
          </Badge>
        </div>

        {/* Add Concept Button */}
        {isHovered && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleAddConcept}
            className="h-6 w-6 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
            title={`Add concept to ${group.name}`}
          >
            <Plus className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Concept List */}
      {isExpanded && (
        <div className="ml-6 space-y-1">
          {groupConcepts.map((concept) => (
            <div
              key={concept.id}
              className={cn(
                "flex items-center p-2 rounded-md cursor-pointer transition-colors",
                "hover:bg-muted/30",
                selectedConceptId === concept.id &&
                  "bg-blue-50 border border-blue-200"
              )}
              onClick={() =>
                handleSelectConcept(
                  selectedConceptId === concept.id ? null : concept.id
                )
              }
            >
              <div className="flex-1">
                <div
                  className={cn(
                    designTokens.typography.body,
                    "text-foreground"
                  )}
                >
                  {/* Highlight search term */}
                  {searchTerm ? (
                    <HighlightedText
                      text={concept.name}
                      highlight={searchTerm}
                    />
                  ) : (
                    concept.name
                  )}
                </div>
                <div
                  className={cn(
                    designTokens.typography.caption,
                    "text-muted-foreground"
                  )}
                >
                  Created {new Date(concept.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}

          {/* Empty State */}
          {groupConcepts.length === 0 && !searchTerm && (
            <div className="p-4 text-center text-muted-foreground">
              <div className={cn(designTokens.typography.caption)}>
                No concepts in this group yet
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onAddConcept && onAddConcept(group.id)}
                className="mt-2 text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add first concept
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Helper component for highlighting search terms
const HighlightedText: React.FC<{ text: string; highlight: string }> = ({
  text,
  highlight,
}) => {
  if (!highlight) return <>{text}</>;

  const parts = text.split(new RegExp(`(${highlight})`, "gi"));

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark key={index} className="bg-yellow-200 text-yellow-900 rounded">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
};
