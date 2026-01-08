import React, { useState, useMemo, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type {
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import { FileText, Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { DroppableConceptGroup } from "./DroppableConceptGroup";
import { DraggableConceptItem } from "./DraggableConceptItem";
import type {
  ConceptGroupRead,
  EnrichedLearningConceptRead,
} from "@/types/api";
import { designTokens, layoutPatterns } from "@/lib/design-system";
import { cn } from "@/lib/utils";

interface HierarchicalConceptListProps {
  groups: ConceptGroupRead[];
  concepts: EnrichedLearningConceptRead[];
  selectedConceptId?: string;
  searchTerm?: string;
  onSelectConcept?: (conceptId: string | null) => void;
  onAddConcept?: (groupId?: string) => void;
  onAddGroup?: () => void;
  onReorderConcept?: (
    conceptId: string,
    newGroupId: string | null,
    newIndex: number
  ) => void;
  className?: string;
}

export const HierarchicalConceptList: React.FC<
  HierarchicalConceptListProps
> = ({
  groups,
  concepts,
  selectedConceptId,
  searchTerm = "",
  onSelectConcept,
  onAddConcept,
  onAddGroup,
  onReorderConcept,
  className,
}) => {
  // Track expanded groups
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // Track active drag item
  const [activeConcept, setActiveConcept] =
    useState<EnrichedLearningConceptRead | null>(null);

  // Track focused concept for keyboard navigation
  const [focusedConceptIndex, setFocusedConceptIndex] = useState<number>(-1);
  const [isKeyboardNavigating, setIsKeyboardNavigating] = useState(false);

  // Configure sensors for drag detection
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    })
  );

  // Separate ungrouped concepts
  const ungroupedConcepts = useMemo(() => {
    return concepts.filter((concept) => {
      const isUngrouped = !concept.group_id;
      const matchesSearch =
        searchTerm === "" ||
        concept.name.toLowerCase().includes(searchTerm.toLowerCase());
      return isUngrouped && matchesSearch;
    });
  }, [concepts, searchTerm]);

  // Filter groups that have matching concepts
  const visibleGroups = useMemo(() => {
    if (!searchTerm) return groups;

    return groups.filter((group) => {
      const hasMatchingConcepts = concepts.some(
        (concept) =>
          concept.group_id === group.id &&
          concept.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      return hasMatchingConcepts;
    });
  }, [groups, concepts, searchTerm]);

  // Create flattened list of all visible concepts for keyboard navigation
  const allVisibleConcepts = useMemo(() => {
    const allVisible: EnrichedLearningConceptRead[] = [];

    // Add concepts from expanded groups first
    visibleGroups.forEach((group) => {
      if (expandedGroups.has(group.id) || searchTerm) {
        const groupConcepts = concepts.filter(
          (concept) =>
            concept.group_id === group.id &&
            (searchTerm === "" ||
              concept.name.toLowerCase().includes(searchTerm.toLowerCase()))
        );
        allVisible.push(...groupConcepts);
      }
    });

    // Add ungrouped concepts
    allVisible.push(...ungroupedConcepts);

    return allVisible;
  }, [visibleGroups, expandedGroups, searchTerm, concepts, ungroupedConcepts]);

  const handleToggleGroup = (groupId: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupId)) {
      newExpanded.delete(groupId);
    } else {
      newExpanded.add(groupId);
    }
    setExpandedGroups(newExpanded);
  };

  const handleSelectConcept = useCallback(
    (conceptId: string | null) => {
      if (onSelectConcept) {
        onSelectConcept(conceptId);
      }
    },
    [onSelectConcept]
  );

  const handleAddConceptToGroup = (groupId: string) => {
    if (onAddConcept) {
      onAddConcept(groupId);
    }
  };

  const handleAddUngroupedConcept = () => {
    if (onAddConcept) {
      onAddConcept();
    }
  };

  // Expand groups automatically when searching
  React.useEffect(() => {
    if (searchTerm && visibleGroups.length > 0) {
      setExpandedGroups(new Set(visibleGroups.map((group) => group.id)));
    }
  }, [searchTerm, visibleGroups]);

  // Reset focused index when concepts change
  React.useEffect(() => {
    if (focusedConceptIndex >= allVisibleConcepts.length) {
      setFocusedConceptIndex(allVisibleConcepts.length > 0 ? 0 : -1);
    }
  }, [allVisibleConcepts, focusedConceptIndex]);

  // Keyboard navigation handlers
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (allVisibleConcepts.length === 0) return;

      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          setIsKeyboardNavigating(true);
          setFocusedConceptIndex((prev) => {
            const nextIndex =
              prev < allVisibleConcepts.length - 1 ? prev + 1 : 0;
            return nextIndex;
          });
          break;

        case "ArrowUp":
          event.preventDefault();
          setIsKeyboardNavigating(true);
          setFocusedConceptIndex((prev) => {
            const nextIndex =
              prev > 0 ? prev - 1 : allVisibleConcepts.length - 1;
            return nextIndex;
          });
          break;

        case "Enter":
          if (
            focusedConceptIndex >= 0 &&
            focusedConceptIndex < allVisibleConcepts.length
          ) {
            event.preventDefault();
            const focusedConcept = allVisibleConcepts[focusedConceptIndex];
            handleSelectConcept(
              selectedConceptId === focusedConcept.id ? null : focusedConcept.id
            );
          }
          break;

        case "Escape":
          event.preventDefault();
          setFocusedConceptIndex(-1);
          setIsKeyboardNavigating(false);
          break;
      }
    },
    [
      allVisibleConcepts,
      focusedConceptIndex,
      selectedConceptId,
      handleSelectConcept,
    ]
  );

  // Add global keyboard shortcut for creating new concept (Ctrl/Cmd + N)
  const handleGlobalKeyDown = React.useCallback(
    (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "n") {
        event.preventDefault();
        if (onAddConcept) {
          onAddConcept();
        }
      }
    },
    [onAddConcept]
  );

  // Set up keyboard event listeners
  React.useEffect(() => {
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [handleGlobalKeyDown]);

  // Drag event handlers
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;

    if (active.data.current?.type === "concept") {
      setActiveConcept(active.data.current.concept);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveConcept(null);

    if (!over || !onReorderConcept) return;

    const activeConceptId = active.id.toString().replace("concept-", "");
    const overData = over.data.current;

    if (overData?.type === "group") {
      // Dropped into a group
      const newGroupId = overData.group.id;
      onReorderConcept(activeConceptId, newGroupId, 0);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;

    // Auto-expand groups when dragging over them
    if (over?.data.current?.type === "group") {
      const groupId = over.data.current.group.id;
      if (!expandedGroups.has(groupId)) {
        setExpandedGroups((prev) => new Set([...prev, groupId]));
      }
    }
  };

  const hasContent = visibleGroups.length > 0 || ungroupedConcepts.length > 0;

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div
        className={cn("flex flex-col h-full", className)}
        onKeyDown={handleKeyDown}
        tabIndex={0}
      >
        {/* Header */}
        <div
          className={cn(
            "flex items-center justify-between p-3 border-b min-w-0"
          )}
        >
          <div className={cn("flex items-center gap-2 min-w-0 flex-1")}>
            <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span
              className={cn(
                designTokens.typography.body,
                "font-medium text-foreground truncate"
              )}
            >
              Concepts
            </span>
          </div>

          {onAddGroup && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onAddGroup}
              className="h-7 w-7 text-muted-foreground hover:text-foreground flex-shrink-0"
              title="Add concept group"
            >
              <Plus className="h-3 w-3" />
            </Button>
          )}
        </div>

        {/* Content */}
        <ScrollArea className="flex-1 p-2">
          {hasContent ? (
            <div className="space-y-2">
              {/* Concept Groups */}
              {visibleGroups.map((group) => (
                <DroppableConceptGroup
                  key={group.id}
                  group={group}
                  concepts={concepts}
                  isExpanded={expandedGroups.has(group.id)}
                  onToggleExpanded={handleToggleGroup}
                  onSelectConcept={handleSelectConcept}
                  onAddConcept={handleAddConceptToGroup}
                  selectedConceptId={selectedConceptId}
                  searchTerm={searchTerm}
                  focusedConceptId={
                    focusedConceptIndex >= 0 &&
                    focusedConceptIndex < allVisibleConcepts.length
                      ? allVisibleConcepts[focusedConceptIndex].id
                      : undefined
                  }
                  isKeyboardNavigating={isKeyboardNavigating}
                />
              ))}

              {/* Ungrouped Concepts */}
              {ungroupedConcepts.length > 0 && (
                <div className="space-y-1">
                  {/* Ungrouped Header */}
                  <div
                    className={cn(
                      layoutPatterns.inline.sm,
                      "items-center justify-between p-2"
                    )}
                  >
                    <span
                      className={cn(
                        designTokens.typography.caption,
                        "text-muted-foreground font-medium"
                      )}
                    >
                      Ungrouped ({ungroupedConcepts.length})
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleAddUngroupedConcept}
                      className="h-5 w-5 text-muted-foreground hover:text-foreground"
                      title="Add ungrouped concept"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Ungrouped Concept List */}
                  <div className="ml-2 space-y-1">
                    {ungroupedConcepts.map((concept) => (
                      <DraggableConceptItem
                        key={concept.id}
                        concept={concept}
                        isSelected={selectedConceptId === concept.id}
                        searchTerm={searchTerm}
                        onSelect={handleSelectConcept}
                        isFocused={
                          focusedConceptIndex >= 0 &&
                          focusedConceptIndex < allVisibleConcepts.length &&
                          allVisibleConcepts[focusedConceptIndex].id ===
                            concept.id
                        }
                        isKeyboardNavigating={isKeyboardNavigating}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />

              {searchTerm ? (
                <>
                  <div
                    className={cn(
                      designTokens.typography.body,
                      "text-muted-foreground mb-2"
                    )}
                  >
                    No concepts found for "{searchTerm}"
                  </div>
                  <div
                    className={cn(
                      designTokens.typography.caption,
                      "text-muted-foreground"
                    )}
                  >
                    Try adjusting your search terms
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={cn(
                      designTokens.typography.body,
                      "text-muted-foreground mb-2"
                    )}
                  >
                    No concepts yet
                  </div>
                  <div
                    className={cn(
                      designTokens.typography.caption,
                      "text-muted-foreground mb-4"
                    )}
                  >
                    Start by creating your first concept or concept group
                  </div>
                  <div className={cn(layoutPatterns.inline.sm)}>
                    {onAddConcept && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onAddConcept()}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Concept
                      </Button>
                    )}
                    {onAddGroup && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onAddGroup}
                        className="text-xs"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add Group
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Create New Concept Button */}
        <div className="p-3 border-t border-border">
          <Button
            onClick={() => onAddConcept && onAddConcept()}
            className="w-full"
            variant="outline"
            size="sm"
            disabled={!onAddConcept}
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Concept</span>
          </Button>
          {onAddConcept && (
            <div
              className={cn(
                designTokens.typography.caption,
                "text-muted-foreground text-center mt-1 truncate"
              )}
            >
              Ctrl+N (Cmd+N on Mac)
            </div>
          )}
        </div>
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {activeConcept ? (
          <DraggableConceptItem
            concept={activeConcept}
            isDragOverlay
            searchTerm={searchTerm}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

// // Helper component for highlighting search terms
// const HighlightedText: React.FC<{ text: string; highlight: string }> = ({
//   text,
//   highlight,
// }) => {
//   if (!highlight) return <>{text}</>;

//   const parts = text.split(new RegExp(`(${highlight})`, "gi"));

//   return (
//     <>
//       {parts.map((part, index) =>
//         part.toLowerCase() === highlight.toLowerCase() ? (
//           <mark key={index} className="bg-yellow-200 text-yellow-900 rounded">
//             {part}
//           </mark>
//         ) : (
//           part
//         )
//       )}
//     </>
//   );
// };
