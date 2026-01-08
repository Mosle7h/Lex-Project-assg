import React, { useMemo } from "react";
import {
  Plus,
  ArrowLeft,
  GripVertical,
  LayoutGrid,
  FileText,
  Check,
  ChevronDown,
} from "lucide-react";
import { Link, useParams, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui";
import type {
  ConceptGroupRead,
  EnrichedLearningConceptRead,
  ConceptFlagRead,
} from "@/types/api";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { useUpdateConceptOrder } from "@/hooks/learningConcepts";
import { useUpdateConceptGroupOrder } from "@/hooks/conceptGroups";
import { toast } from "sonner";
import {
  DndContext,
  type DragEndEvent,
  useSensor,
  useSensors,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { Badge } from "../ui/badge";
import { CSS } from "@dnd-kit/utilities";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

interface SimpleConceptListProps {
  groups: ConceptGroupRead[];
  concepts: EnrichedLearningConceptRead[];
  flags: ConceptFlagRead[];
  searchGroupTerm: string;
  searchConceptTerm: string;
  selectedGroupId: string | "ungrouped" | null;
  setSelectedGroupId: (groupId: string | "ungrouped" | null) => void;
  onAddGroup: () => void;
  onAddConcept: (groupId: string | "ungrouped" | null) => void;
  flagSearch?: string | null;
  setFlagSearch?: (value: string | null) => void;
  className?: string;
  viewMode: "groups" | "all";
  setViewMode: (mode: "groups" | "all") => void;
}

export const SimpleConceptList: React.FC<SimpleConceptListProps> = ({
  groups,
  concepts,
  flags,
  searchGroupTerm,
  searchConceptTerm,
  selectedGroupId,
  setSelectedGroupId,
  onAddGroup,
  onAddConcept,
  flagSearch,
  setFlagSearch,
  className,
  viewMode,
  setViewMode,
}) => {
  const { projectId } = useParams({ from: "/concept-projects/$projectId" });
  const { conceptId: selectedConceptId } = useSearch({
    from: "/concept-projects/$projectId",
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { mutateAsync: updateGroupOrderAsync } = useUpdateConceptGroupOrder();
  const { mutateAsync: updateConceptOrderAsync } = useUpdateConceptOrder();

  const selectedGroup =
    selectedGroupId === "ungrouped"
      ? { id: "ungrouped", name: "Ungrouped" }
      : groups.find((g) => g.id === selectedGroupId);

  // Compute which concepts to show based on viewMode and selectedGroupId
  const conceptsToShow = useMemo(() => {
    if (viewMode === "all") {
      return concepts;
    }
    if (selectedGroupId === "ungrouped") {
      return concepts.filter((c) => !c.group_id);
    }
    return concepts.filter((c) => c.group_id === selectedGroupId);
  }, [concepts, viewMode, selectedGroupId]);

  // Filter and sort groups
  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(searchGroupTerm.trim().toLowerCase())
  );
  const sortedGroups = filteredGroups.sort(
    (a, b) => a.order_index - b.order_index
  );

  // Whether there are any ungrouped concepts at all
  const hasUngroupedConcepts = conceptsToShow.some((c) => !c.group_id);

  // Filter and sort concepts
  const filteredConcepts = conceptsToShow.filter((concept) => {
    const matchesSearch = concept.name
      .toLowerCase()
      .includes(searchConceptTerm.trim().toLowerCase());

    // Flag filter
    let matchesFlag = true;
    if (flagSearch === "unflagged") {
      matchesFlag = !concept.flag_id;
    } else if (flagSearch) {
      matchesFlag = concept.flag_id === flagSearch;
    }

    return matchesSearch && matchesFlag;
  });
  // Map group id to order_index for fast lookup
  const groupOrderIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const group of groups) {
      map[group.id] = group.order_index;
    }
    return map;
  }, [groups]);

  const sortedConcepts = filteredConcepts.slice().sort((a, b) => {
    // Use -Infinity for ungrouped so they appear first
    const aGroupIndex = a.group_id
      ? groupOrderIndexMap[a.group_id] ?? Infinity
      : -Infinity;
    const bGroupIndex = b.group_id
      ? groupOrderIndexMap[b.group_id] ?? Infinity
      : -Infinity;
    if (aGroupIndex !== bGroupIndex) {
      return aGroupIndex - bGroupIndex;
    }
    return a.order_index - b.order_index;
  });

  const handleDragEndGroup = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedGroups.findIndex((g) => g.id === active.id);
    const newIndex = sortedGroups.findIndex((g) => g.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedGroups = arrayMove(sortedGroups, oldIndex, newIndex);
    const movedGroup = newOrderedGroups[newIndex];
    const prev = newOrderedGroups[newIndex - 1];
    const next = newOrderedGroups[newIndex + 1];

    let order_index: number;
    if (!prev) {
      order_index = (next?.order_index ?? 0) / 2;
    } else if (!next) {
      order_index = prev.order_index + 10.0;
    } else {
      order_index = (prev.order_index + next.order_index) / 2;
    }

    try {
      await updateGroupOrderAsync({
        id: movedGroup.id,
        data: { order_index },
      });
    } catch {
      toast.error("Failed to update group order");
    }
  };

  const handleDragEndConcept = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedConcepts.findIndex((c) => c.id === active.id);
    const newIndex = sortedConcepts.findIndex((c) => c.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedConcepts = arrayMove(sortedConcepts, oldIndex, newIndex);
    const movedConcept = newOrderedConcepts[newIndex];
    const prev = newOrderedConcepts[newIndex - 1];
    const next = newOrderedConcepts[newIndex + 1];

    let newOrderIndex: number;
    if (!prev) {
      newOrderIndex = (next?.order_index ?? 0) / 2;
    } else if (!next) {
      newOrderIndex = prev.order_index + 10.0;
    } else {
      newOrderIndex = (prev.order_index + next.order_index) / 2;
    }

    try {
      await updateConceptOrderAsync({
        conceptId: movedConcept.id,
        orderIndex: newOrderIndex,
        groupId: selectedGroupId,
      });
    } catch {
      toast.error("Failed to update concept order");
    }
  };

  return (
    <div className={cn("flex flex-col flex-1 overflow-x-hidden", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {viewMode === "groups" ? (
            selectedGroup ? (
              <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            ) : (
              <LayoutGrid className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            )
          ) : (
            <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          )}
          <span
            className={cn(
              designTokens.typography.body,
              "font-medium text-foreground truncate"
            )}
          >
            {viewMode === "groups"
              ? selectedGroup?.name ?? "Groups"
              : "All Concepts"}
          </span>
        </div>
        {/* Dropdown at far right for view mode */}
        {!selectedGroup && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
              >
                View <ChevronDown className="h-4 w-4 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setViewMode("groups")}
                className="flex items-center"
              >
                <span>Groups</span>
                {viewMode === "groups" && <Check className="h-4 w-4 ml-auto" />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setViewMode("all")}
                className="flex items-center"
              >
                <span>All Concepts</span>
                {viewMode === "all" && <Check className="h-4 w-4 ml-auto" />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {selectedGroup && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedGroupId(null);
              setFlagSearch?.(null); // Reset flag filter when going back to groups
            }}
            className="text-xs"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Groups
          </Button>
        )}
      </div>

      {/* List */}
      <div className="p-2 flex-1 max-w-full overflow-x-hidden overflow-y-scroll">
        {/* All Concepts View */}
        {!selectedGroup && viewMode === "all" ? (
          sortedConcepts.length === 0 ? (
            searchConceptTerm ? (
              <EmptyState
                message="No concepts found"
                subtext={`No matches for "${searchConceptTerm}"`}
                onAdd={() => onAddConcept(null)}
                addLabel="Add Concept"
              />
            ) : (
              <EmptyState
                message="No concepts in this project"
                subtext="Start by creating your first concept"
                onAdd={() => onAddConcept(null)}
                addLabel="Add Concept"
              />
            )
          ) : (
            <div className="space-y-1">
              {sortedConcepts.map((concept) => (
                <ConceptItem
                  key={concept.id}
                  id={concept.id}
                  concept={concept}
                  flags={flags}
                  isSelected={selectedConceptId === concept.id}
                  projectId={projectId}
                  searchTerm={searchConceptTerm}
                  // No drag handle in all-concepts view
                  noDrag
                />
              ))}
            </div>
          )
        ) : !selectedGroup ? (
          // Groups View
          <div className="space-y-2">
            {hasUngroupedConcepts && (
              <GroupCard
                id="ungrouped"
                group={{ name: "Ungrouped", id: "ungrouped" }}
                onClick={() => setSelectedGroupId("ungrouped")}
                isDraggable={false}
              />
            )}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEndGroup}
            >
              <div className="space-y-1">
                <SortableContext
                  items={sortedGroups.map((g) => g.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {sortedGroups.map((group) => (
                    <GroupCard
                      key={group.id}
                      id={group.id}
                      group={group}
                      onClick={() => setSelectedGroupId(group.id)}
                    />
                  ))}
                </SortableContext>
              </div>
            </DndContext>
          </div>
        ) : sortedConcepts.length === 0 ? (
          searchConceptTerm ? (
            <EmptyState
              message="No concepts found"
              subtext={`No matches for "${searchConceptTerm}"`}
              onAdd={() => onAddConcept(selectedGroupId)}
              addLabel="Add Concept"
            />
          ) : (
            <EmptyState
              message="No concepts in this group"
              subtext="Start by creating your first concept"
              onAdd={() => onAddConcept(selectedGroupId)}
              addLabel="Add Concept"
            />
          )
        ) : (
          // Concepts View (by group)
          <div className="space-y-1">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEndConcept}
            >
              <SortableContext
                items={sortedConcepts.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {sortedConcepts.map((concept) => (
                  <ConceptItem
                    key={concept.id}
                    id={concept.id}
                    concept={concept}
                    flags={flags}
                    isSelected={selectedConceptId === concept.id}
                    projectId={projectId}
                    searchTerm={searchConceptTerm}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        )}
      </div>

      {/* Create Button */}
      <div className="p-3 border-t border-border">
        {viewMode === "groups" && !selectedGroup ? (
          <Button
            onClick={onAddGroup}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Group</span>
          </Button>
        ) : (
          <Button
            onClick={() => onAddConcept(selectedGroupId)}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Concept</span>
          </Button>
        )}
      </div>
    </div>
  );
};

const EmptyState: React.FC<{
  message: string;
  subtext: string;
  onAdd: () => void;
  addLabel: string;
}> = ({ message, subtext, onAdd, addLabel }) => (
  <div className="flex flex-col items-center justify-center h-full text-center p-6">
    <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
    <div
      className={cn(designTokens.typography.body, "text-muted-foreground mb-2")}
    >
      {message}
    </div>
    <div
      className={cn(
        designTokens.typography.caption,
        "text-muted-foreground mb-4"
      )}
    >
      {subtext}
    </div>
    <Button variant="outline" size="sm" onClick={onAdd} className="text-xs">
      <Plus className="h-3 w-3 mr-1" />
      {addLabel}
    </Button>
  </div>
);

const GroupCard: React.FC<{
  id: string;
  group: { id: string; name: string };
  onClick: () => void;
  isDraggable?: boolean;
}> = ({ id, group, onClick, isDraggable = true }) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id, disabled: !isDraggable });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className="p-3 rounded-md border hover:bg-accent flex items-center justify-between"
      onClick={onClick}
    >
      <div className="font-medium cursor-pointer flex-grow">{group.name}</div>
      {isDraggable && (
        <div {...listeners} className="p-1 cursor-grab active:cursor-grabbing">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
};

interface ConceptItemProps {
  id: string;
  concept: EnrichedLearningConceptRead;
  isSelected: boolean;
  searchTerm: string;
  projectId: string;
  flags: ConceptFlagRead[];
}

const ConceptItem: React.FC<ConceptItemProps & { noDrag?: boolean }> = ({
  id,
  concept,
  isSelected,
  searchTerm,
  projectId,
  flags,
  noDrag,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id, disabled: !!noDrag });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };
  const subtitle = concept.subtitle || "";
  const flag = flags.find((f) => f.id === concept.flag_id);
  const flagName = flag?.name;

  const getFlagDisplay = (flagName?: string) => {
    if (!flagName) return null;
    const DEFAULT_FLAG_COLORS: Record<string, string> = {
      "IN PROGRESS": "bg-yellow-100 text-yellow-800 border-yellow-300",
      CHECK: "bg-orange-100 text-orange-800 border-orange-300",
      DONE: "bg-green-100 text-green-800 border-green-300",
    };
    return {
      variant: "secondary" as const,
      className:
        DEFAULT_FLAG_COLORS[flagName] ??
        "bg-blue-100 text-blue-800 border-blue-300",
      label: flagName,
    };
  };

  const flagDisplay = getFlagDisplay(flagName);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className="relative rounded-md"
    >
      <Link
        to="/concept-projects/$projectId"
        params={{ projectId }}
        search={(prev) => ({
          ...prev,
          conceptId: isSelected ? undefined : concept.id,
        })}
        preload="intent"
        className={cn(
          "block space-y-0.5 p-2 pr-8 rounded-md transition-colors",
          "hover:bg-accent/50 focus:bg-accent focus:outline-none",
          isSelected && "bg-accent border border-accent-foreground/20"
        )}
      >
        {flagDisplay && (
          <Badge
            variant={flagDisplay.variant}
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium border",
              flagDisplay.className
            )}
          >
            {flagDisplay.label}
          </Badge>
        )}
        <div className="w-full text-sm font-medium truncate">
          <HighlightedText text={concept.name} highlight={searchTerm} />
        </div>
        {subtitle && (
          <div
            className="w-full text-xs text-muted-foreground truncate mt-0.5"
            title={subtitle}
          >
            {subtitle}
          </div>
        )}
      </Link>

      {!noDrag && (
        <div
          {...listeners}
          className="absolute top-1/2 right-1 -translate-y-1/2 p-1 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
};

// Helper component for highlighting search terms
export const HighlightedText: React.FC<{ text: string; highlight: string }> = ({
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
