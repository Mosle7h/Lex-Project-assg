import React from "react";
import { Button, LoadingSpinner } from "../ui";
import { FileText, Plus, ArrowLeft, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { designTokens } from "@/lib/design-system";
import {
  DndContext,
  useSensors,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { LevelRead, EnrichedLanguageFunctionRead } from "@/types/api";
import {
  useLevelFunctions,
  useUpdateFunctionLevelOrder,
} from "@/hooks/functionLevels";
import { useUpdateLanguageFunctionOrderIndex } from "@/hooks/languageFunctions";
import { useParams, Link, useSearch } from "@tanstack/react-router";
import { HighlightedText } from "./SimpleConceptList";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { toast } from "sonner";

interface LevelListProps {
  levels: LevelRead[];
  searchLevelTerm: string;
  searchFunctionTerm: string;
  selectedLevelId: string | null;
  setSelectedLevelId: (levelId: string | null) => void;
  onAddLevel: () => void;
  onAddFunction: (levelId: string) => void;
  className?: string;
}

export const LevelList: React.FC<LevelListProps> = ({
  levels,
  searchLevelTerm,
  searchFunctionTerm,
  selectedLevelId,
  setSelectedLevelId,
  onAddLevel,
  onAddFunction,
  className,
}) => {
  const { projectId } = useParams({ from: "/function-projects/$projectId" });
  const { functionId } = useSearch({ from: "/function-projects/$projectId" });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: levelFunctionsData, isLoading: isLoadingLevelFunctions } =
    useLevelFunctions(selectedLevelId || "");

  const { mutateAsync: updateLevelOrderAsync } = useUpdateFunctionLevelOrder();

  const { mutateAsync: updateLanguageFunctionOrderAsync } =
    useUpdateLanguageFunctionOrderIndex();

  const selectedLevel = levels.find((l) => l.id === selectedLevelId);
  const selectedLevelFunctions = selectedLevel
    ? levelFunctionsData?.data || []
    : [];

  // Filter levels by searchLevelTerm (case-insensitive)
  const filteredLevels = levels.filter((level) =>
    level.name.toLowerCase().includes(searchLevelTerm.trim().toLowerCase())
  );
  const sortedLevels = filteredLevels.sort(
    (a, b) => a.order_index - b.order_index
  );

  // Filter and sort functions by searchFunctionTerm
  const filteredLevelFunctions = selectedLevelFunctions.filter((fn) => {
    const term = searchFunctionTerm.trim().toLowerCase();
    if (!term) return true;
    return fn.name.toLowerCase().includes(term);
  });
  const sortedLevelFunctions = filteredLevelFunctions.sort(
    (a, b) => a.order_index - b.order_index
  );

  const handleDragEndLevel = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedLevels.findIndex((l) => l.id === active.id);
    const newIndex = sortedLevels.findIndex((l) => l.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Get new ordering
    const newOrderedLevels = arrayMove(sortedLevels, oldIndex, newIndex);
    const movedLevel = newOrderedLevels[newIndex];
    const prev = newOrderedLevels[newIndex - 1] || null;
    const next = newOrderedLevels[newIndex + 1] || null;

    let order_index: number;

    if (!prev && next) {
      // Moved to start
      order_index = next.order_index / 2;
    } else if (prev && !next) {
      // Moved to end
      order_index = prev.order_index + 10.0;
    } else if (prev && next) {
      // Moved between two
      order_index = (prev.order_index + next.order_index) / 2;
    } else {
      // Only one item
      order_index = 10.0;
    }

    try {
      await updateLevelOrderAsync({
        id: movedLevel.id,
        level_name: movedLevel.name,
        level_description: movedLevel.description,
        order_index,
      });
    } catch {
      toast.error("Failed to update level order");
    }
  };

  const handleDragEndFunction = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedLevelFunctions.findIndex((f) => f.id === active.id);
    const newIndex = sortedLevelFunctions.findIndex((f) => f.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedFunctions = arrayMove(
      sortedLevelFunctions,
      oldIndex,
      newIndex
    );
    const movedFunction = newOrderedFunctions[newIndex];
    const prev = newOrderedFunctions[newIndex - 1] || null;
    const next = newOrderedFunctions[newIndex + 1] || null;

    let order_index: number;

    if (!prev && next) {
      // Moved to start
      order_index = next.order_index / 2;
    } else if (prev && !next) {
      // Moved to end
      order_index = prev.order_index + 10.0;
    } else if (prev && next) {
      // Moved between two
      order_index = (prev.order_index + next.order_index) / 2;
    } else {
      // Only one item
      order_index = 10.0;
    }

    try {
      await updateLanguageFunctionOrderAsync({
        functionId: movedFunction.id,
        data: { order_index },
      });
    } catch {
      toast.error("Failed to update function order");
    }
  };

  return (
    <div className={cn("flex flex-col flex-1 overflow-x-hidden", className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span
            className={cn(
              designTokens.typography.body,
              "font-medium text-foreground truncate"
            )}
          >
            {selectedLevel ? selectedLevel.name : "Levels"}
          </span>
        </div>
        {selectedLevel && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedLevelId(null)}
            className="text-xs"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Levels
          </Button>
        )}
      </div>

      {/* List */}
      <div className="p-2 flex-1 max-w-full overflow-x-hidden overflow-y-scroll">
        {!selectedLevel ? (
          sortedLevels.length === 0 ? (
            levels.length === 0 && !searchLevelTerm ? (
              <EmptyState
                message="No levels yet"
                subtext="Start by creating your first level"
                onAdd={onAddLevel}
                addLabel="Add Level"
              />
            ) : (
              <EmptyState
                message="No levels found"
                subtext={`No matches for "${searchLevelTerm}"`}
                onAdd={onAddLevel}
                addLabel="Add Level"
              />
            )
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEndLevel}
            >
              <div className="space-y-1">
                <SortableContext
                  items={sortedLevels}
                  strategy={verticalListSortingStrategy}
                >
                  {sortedLevels.map((level) => (
                    <LevelCard
                      key={level.id}
                      id={level.id}
                      level={level}
                      onClick={() => setSelectedLevelId(level.id)}
                    />
                  ))}
                </SortableContext>
              </div>
            </DndContext>
          )
        ) : isLoadingLevelFunctions ? (
          <div className="flex items-center justify-center h-full">
            <LoadingSpinner />
          </div>
        ) : sortedLevelFunctions.length === 0 ? (
          searchFunctionTerm ? (
            <EmptyState
              message="No functions found"
              subtext={`No matches for "${searchFunctionTerm}"`}
              onAdd={() => onAddFunction(selectedLevel.id)}
              addLabel="Add Function"
            />
          ) : (
            <EmptyState
              message="No functions in this level"
              subtext="Start by creating your first function"
              onAdd={() => onAddFunction(selectedLevel.id)}
              addLabel="Add Function"
            />
          )
        ) : (
          <div className="space-y-1">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEndFunction}
            >
              <SortableContext
                items={sortedLevelFunctions}
                strategy={verticalListSortingStrategy}
              >
                {sortedLevelFunctions.map((fn) => (
                  <FunctionCard
                    key={fn.id}
                    id={fn.id}
                    fn={fn}
                    isSelected={functionId === fn.id}
                    projectId={projectId || ""}
                    selectedFunctionId={functionId || ""}
                    searchTerm={searchFunctionTerm}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        )}
      </div>

      {/* Create Button */}
      <div className="p-3 border-t border-border">
        {!selectedLevel ? (
          <Button
            onClick={onAddLevel}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Level</span>
          </Button>
        ) : (
          <Button
            onClick={() => onAddFunction(selectedLevel.id)}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Function</span>
          </Button>
        )}
      </div>
    </div>
  );
};

const LevelCard: React.FC<{
  id: string;
  level: LevelRead;
  onClick: () => void;
}> = ({ id, level, onClick }) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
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
      <div className="font-medium cursor-pointer flex-grow">{level.name}</div>
      <div {...listeners} className="p-1 cursor-grab active:cursor-grabbing">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
};

interface FunctionCardProps {
  id: string;
  fn: EnrichedLanguageFunctionRead;
  selectedFunctionId: string;
  isSelected: boolean;
  projectId: string;
  searchTerm: string;
}

const FunctionCard: React.FC<FunctionCardProps> = ({
  id,
  fn,
  isSelected,
  projectId,
  selectedFunctionId,
  searchTerm,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className="relative rounded-md"
    >
      <Link
        to="/function-projects/$projectId"
        params={{ projectId }}
        search={{
          functionId: selectedFunctionId === fn.id ? undefined : fn.id,
        }}
        preload="intent"
        className={cn(
          "block space-y-0.5 p-2 pr-8 rounded-md transition-colors",
          "hover:bg-accent/50 focus:bg-accent focus:outline-none",
          isSelected && "bg-accent border border-accent-foreground/20"
        )}
      >
        {/* Function name */}
        <div className="w-full text-sm font-medium truncate">
          {searchTerm ? (
            <HighlightedText text={fn.name} highlight={searchTerm} />
          ) : (
            fn.name
          )}
        </div>
        {/* Description (if present) */}
        {fn.description && (
          <div
            className="w-full text-xs text-muted-foreground truncate mt-0.5"
            title={fn.description}
          >
            {fn.description}
          </div>
        )}
      </Link>
      <div
        {...listeners}
        className="absolute top-1/2 right-1 -translate-y-1/2 p-1 cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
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
