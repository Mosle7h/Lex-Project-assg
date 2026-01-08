import React, { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DraggableConceptItem } from "./DraggableConceptItem";
import type {
  ConceptGroupRead,
  EnrichedLearningConceptRead,
} from "@/types/api";
import { designTokens, layoutPatterns } from "@/lib/design-system";
import { cn } from "@/lib/utils";

interface DroppableConceptGroupProps {
  group: ConceptGroupRead;
  concepts: EnrichedLearningConceptRead[];
  isExpanded?: boolean;
  onToggleExpanded?: (groupId: string) => void;
  onSelectConcept?: (conceptId: string | null) => void;
  onAddConcept?: (groupId: string) => void;
  selectedConceptId?: string;
  searchTerm?: string;
  focusedConceptId?: string;
  isKeyboardNavigating?: boolean;
  className?: string;
}

export const DroppableConceptGroup: React.FC<DroppableConceptGroupProps> = ({
  group,
  concepts,
  isExpanded = false,
  onToggleExpanded,
  onSelectConcept,
  onAddConcept,
  selectedConceptId,
  searchTerm = "",
  focusedConceptId,
  isKeyboardNavigating = false,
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

  // Set up droppable for the concept list area
  const { isOver, setNodeRef } = useDroppable({
    id: `group-${group.id}`,
    data: {
      type: "group",
      group,
    },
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

  // Don't render if no concepts match search
  if (searchTerm && groupConcepts.length === 0) {
    return null;
  }

  // Create sortable items array for concepts
  const sortableItems = groupConcepts.map((concept) => `concept-${concept.id}`);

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

      {/* Droppable Concept List */}
      {isExpanded && (
        <div
          ref={setNodeRef}
          className={cn(
            "ml-6 space-y-1 min-h-[2rem] rounded-md transition-colors",
            isOver && "bg-blue-50 border-2 border-dashed border-blue-300"
          )}
        >
          <SortableContext
            items={sortableItems}
            strategy={verticalListSortingStrategy}
          >
            {groupConcepts.map((concept) => (
              <DraggableConceptItem
                key={concept.id}
                concept={concept}
                isSelected={selectedConceptId === concept.id}
                searchTerm={searchTerm}
                onSelect={onSelectConcept}
                isFocused={focusedConceptId === concept.id}
                isKeyboardNavigating={isKeyboardNavigating}
              />
            ))}
          </SortableContext>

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

          {/* Drop Zone Indicator */}
          {isOver && groupConcepts.length > 0 && (
            <div className="p-2 text-center text-blue-600 text-sm font-medium">
              Drop here to add to {group.name}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
