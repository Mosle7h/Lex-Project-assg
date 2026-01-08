import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "@tanstack/react-form";
import {
  useAddConceptToFunction,
  useRemoveConceptFromFunction,
  useUpdateAssociatedConceptRepetitions,
} from "@/hooks/languageFunctions";
import { Button, LoadingSpinner } from "@/components/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLearningConcepts } from "@/hooks/learningConcepts";
import { useUpdateAssociatedConceptOrder } from "@/hooks/languageFunctions";
import { useConceptGroups } from "@/hooks/conceptGroups";
import { useConceptFlags } from "@/hooks/conceptFlags";
import { toast } from "sonner";
import type { EnrichedLearningConceptRead } from "@/types/api";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Flag, Filter, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useListAssociatedLearningConceptIds } from "@/hooks/languageProjects";

interface FunctionConceptAssociationsProps {
  functionId: string;
  conceptProjectId: string;
  relatedConcepts: EnrichedLearningConceptRead[];
  functionProjectId: string;
}

const FunctionConceptAssociations: React.FC<
  FunctionConceptAssociationsProps
> = ({ functionId, conceptProjectId, relatedConcepts, functionProjectId }) => {
  const { mutateAsync: addConceptAsync, isPending: isAddingConcept } =
    useAddConceptToFunction();
  const { mutateAsync: removeConceptAsync, isPending: isRemovingConcept } =
    useRemoveConceptFromFunction();

  const { data: conceptsData } = useLearningConcepts(conceptProjectId);
  const { data: conceptGroupsData } = useConceptGroups(conceptProjectId);
  const { data: conceptFlagsData } = useConceptFlags(conceptProjectId);

  const concepts = useMemo(() => conceptsData?.data || [], [conceptsData]);
  const relatedIds = useMemo(
    () => new Set(relatedConcepts.map((c) => c.id)),
    [relatedConcepts]
  );

  // Concepts already associated to any function within the current Function Project
  const { data: associatedIdsResult } =
    useListAssociatedLearningConceptIds(functionProjectId);
  const associatedInProjectIds = useMemo(
    () => new Set(associatedIdsResult?.data || []),
    [associatedIdsResult]
  );

  // Separate concepts into associated and available
  const associatedConcepts = useMemo(() => relatedConcepts, [relatedConcepts]);

  const availableConcepts = useMemo(
    () => concepts.filter((c) => !relatedIds.has(c.id)),
    [concepts, relatedIds]
  );

  const handleRemoveConcept = async (conceptId: string) => {
    try {
      await removeConceptAsync({ functionId, conceptId, functionProjectId });
      toast.success("Concept removed from function");
    } catch (error) {
      toast.error("Failed to remove concept from function");
      console.error(error);
    }
  };

  const handleAddConcept = async (conceptId: string) => {
    try {
      await addConceptAsync({ functionId, conceptId, functionProjectId });
      toast.success("Concept added to function");
    } catch (error) {
      toast.error("Failed to add concept to function");
      console.error(error);
    }
  };

  const removeLoadingStates = useMemo(() => {
    const states: Record<string, boolean> = {};
    if (isRemovingConcept) {
      relatedConcepts.forEach((concept) => {
        states[concept.id] = true;
      });
    }
    return states;
  }, [isRemovingConcept, relatedConcepts]);

  const addLoadingStates = useMemo(() => {
    const states: Record<string, boolean> = {};
    if (isAddingConcept) {
      availableConcepts.forEach((concept) => {
        states[concept.id] = true;
      });
    }
    return states;
  }, [isAddingConcept, availableConcepts]);

  const allFlags = useMemo(
    () =>
      conceptFlagsData?.data?.map((f) => ({ id: f.id, name: f.name })) || [],
    [conceptFlagsData]
  );
  const allGroups = useMemo(
    () =>
      conceptGroupsData?.data?.map((g) => ({
        id: g.id,
        name: g.name,
        order_index: g.order_index,
      })) || [],
    [conceptGroupsData]
  );

  return (
    <div className="w-full">
      <h3
        className="pl-2 font-semibold cursor-help text-lg mb-4"
        title="Learning concepts that are associated with this function. You can add or remove concepts to define what curriculum content this function covers."
      >
        Concepts
      </h3>
      <div className="flex flex-row gap-0 w-full h-112">
        {/* Associated Concepts Box */}
        <ConceptColumn
          type="associated"
          functionId={functionId}
          concepts={associatedConcepts}
          actionLabel="Remove"
          onAction={handleRemoveConcept}
          loadingStates={removeLoadingStates}
          allFlags={allFlags}
          allGroups={allGroups}
          emptyMessage="No associated concepts"
          className="mr-4"
          associatedInProjectIds={associatedInProjectIds}
        />

        {/* Vertical Separator */}
        <div className="w-px bg-border mx-2 h-auto rounded-full self-stretch" />

        {/* Available Concepts Box */}
        <ConceptColumn
          type="available"
          functionId={functionId}
          concepts={availableConcepts}
          actionLabel="Add"
          onAction={handleAddConcept}
          loadingStates={addLoadingStates}
          allFlags={allFlags}
          allGroups={allGroups}
          emptyMessage="No available concepts"
          className="ml-4"
          associatedInProjectIds={associatedInProjectIds}
        />
      </div>
    </div>
  );
};

type GroupWithOrder = { id: string; name: string; order_index: number };
interface ConceptColumnProps {
  type: "associated" | "available";
  functionId: string;
  concepts: EnrichedLearningConceptRead[];
  actionLabel: string;
  onAction: (conceptId: string) => void;
  loadingStates: Record<string, boolean>;
  allFlags: { id: string; name: string }[];
  allGroups: GroupWithOrder[];
  emptyMessage: string;
  className?: string;
  associatedInProjectIds?: Set<string>;
}

const ConceptColumn: React.FC<ConceptColumnProps> = ({
  type,
  functionId,
  concepts,
  actionLabel,
  onAction,
  loadingStates,
  allFlags,
  allGroups,
  emptyMessage,
  className = "",
  associatedInProjectIds = new Set(),
}) => {
  const { mutateAsync: updateAssociatedConceptOrderAsync } =
    useUpdateAssociatedConceptOrder();

  // Internal state management for this column
  const [textSearch, setTextSearch] = useState("");
  const [flagSearch, setFlagSearch] = useState<string | null>(null);
  const [groupSearch, setGroupSearch] = useState<string | null>(null);

  // Filtering logic moved into the component
  const filteredConcepts = useMemo(() => {
    let filtered = concepts;

    // Text search
    if (textSearch.trim()) {
      filtered = filtered.filter((c) =>
        c.name.toLowerCase().includes(textSearch.toLowerCase())
      );
    }

    // Flag filter
    if (flagSearch === "unflagged") {
      filtered = filtered.filter((c) => !c.flag_id);
    } else if (flagSearch) {
      filtered = filtered.filter((c) => c.flag_id === flagSearch);
    }

    // Group filter
    if (groupSearch === "ungrouped") {
      filtered = filtered.filter((c) => !c.group_id);
    } else if (groupSearch) {
      filtered = filtered.filter((c) => c.group_id === groupSearch);
    }

    if (type === "associated") {
      return filtered.sort(
        (a, b) => (a.related_order_index ?? 0) - (b.related_order_index ?? 0)
      );
    } else {
      // available: first not-associated, then associated in project; within buckets sort by group order_index then concept order_index
      return filtered.sort((a, b) => {
        const aAssociated = associatedInProjectIds.has(a.id);
        const bAssociated = associatedInProjectIds.has(b.id);
        if (aAssociated !== bAssociated) {
          return aAssociated ? 1 : -1; // not-associated first
        }
        const groupA = allGroups.find((g) => g.id === a.group_id);
        const groupB = allGroups.find((g) => g.id === b.group_id);
        const groupOrderA = a.group_id
          ? groupA?.order_index ?? Infinity
          : -Infinity;
        const groupOrderB = b.group_id
          ? groupB?.order_index ?? Infinity
          : -Infinity;
        if (groupOrderA !== groupOrderB) {
          return groupOrderA - groupOrderB;
        }
        return a.order_index - b.order_index;
      });
    }
  }, [
    concepts,
    textSearch,
    flagSearch,
    groupSearch,
    type,
    allGroups,
    associatedInProjectIds,
  ]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor)
  );

  const handleDragEndConcept = async (event: DragEndEvent) => {
    if (type !== "associated") return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = filteredConcepts.findIndex((c) => c.id === active.id);
    const newIndex = filteredConcepts.findIndex((c) => c.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedConcepts = arrayMove(filteredConcepts, oldIndex, newIndex);
    const movedConcept = newOrderedConcepts[newIndex];
    const prevConcept = newIndex > 0 ? newOrderedConcepts[newIndex - 1] : null;
    const nextConcept =
      newIndex < newOrderedConcepts.length - 1
        ? newOrderedConcepts[newIndex + 1]
        : null;

    const prevOrder = prevConcept?.related_order_index;
    const nextOrder = nextConcept?.related_order_index;

    let newOrderIndex: number;
    if (!prevConcept) {
      newOrderIndex = (nextOrder ?? 0) / 2;
    } else if (!nextConcept) {
      newOrderIndex = (prevOrder ?? 0) + 10.0;
    } else {
      newOrderIndex = ((prevOrder ?? 0) + (nextOrder ?? 0)) / 2;
    }

    try {
      await updateAssociatedConceptOrderAsync({
        functionId,
        conceptId: movedConcept.id,
        data: {
          order_index: newOrderIndex,
        },
      });
    } catch {
      toast.error("Failed to update concept order");
    }
  };

  const title =
    type === "associated" ? "Associated Concepts" : "Available Concepts";

  const titleTooltip =
    type === "associated"
      ? "Concepts currently associated with this function. Drag to reorder them."
      : "Concepts available to add to this function. Click Add to associate them.";

  return (
    <div
      className={`flex-1 rounded-2xl border p-4 bg-muted/50 min-w-[280px] flex flex-col ${className}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span
          className="font-semibold cursor-help text-sm"
          title={titleTooltip}
        >
          {title}
        </span>
        <div className="flex flex-row items-center gap-1">
          <FlagFilterDropdown
            value={flagSearch}
            onChange={setFlagSearch}
            concepts={concepts}
            allFlags={allFlags}
          />
          <GroupFilterDropdown
            value={groupSearch}
            onChange={setGroupSearch}
            concepts={concepts}
            allGroups={allGroups}
          />
          <input
            type="text"
            value={textSearch}
            onChange={(e) => setTextSearch(e.target.value)}
            placeholder="Search..."
            className="border rounded px-2 py-1 text-xs bg-card text-foreground focus:outline-none focus:ring focus:border-primary"
            style={{ minWidth: 60 }}
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
        {filteredConcepts.length === 0 ? (
          <div className="text-muted-foreground text-xs text-center mt-8">
            {emptyMessage}
          </div>
        ) : type === "associated" ? (
          <DndContext
            onDragEnd={handleDragEndConcept}
            sensors={sensors}
            collisionDetection={closestCenter}
          >
            <SortableContext
              items={filteredConcepts.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredConcepts.map((concept) => (
                <ConceptItem
                  functionId={functionId}
                  id={concept.id}
                  key={concept.id}
                  concept={concept}
                  actionLabel={actionLabel}
                  onAction={() => onAction(concept.id)}
                  loading={loadingStates[concept.id] || false}
                  disabled={loadingStates[concept.id] || false}
                  draggable={true}
                />
              ))}
            </SortableContext>
          </DndContext>
        ) : (
          filteredConcepts.map((concept) => (
            <ConceptItem
              functionId={functionId}
              id={concept.id}
              key={concept.id}
              concept={concept}
              actionLabel={actionLabel}
              onAction={() => onAction(concept.id)}
              loading={loadingStates[concept.id] || false}
              disabled={
                loadingStates[concept.id] ||
                associatedInProjectIds.has(concept.id)
              }
              draggable={false}
            />
          ))
        )}
      </div>
    </div>
  );
};

// ConceptItem component moved outside
const ConceptItem: React.FC<{
  functionId: string;
  id: string;
  concept: EnrichedLearningConceptRead;
  actionLabel: string;
  onAction: () => void;
  loading: boolean;
  disabled: boolean;
  draggable?: boolean;
}> = ({
  functionId,
  id,
  concept,
  actionLabel,
  onAction,
  loading,
  disabled,
  draggable = true,
}) => {
  const { mutateAsync: updateAssociatedConceptRepetitionsAsync } =
    useUpdateAssociatedConceptRepetitions();

  const form = useForm({
    defaultValues: {
      repetitions: concept.repetitions ?? 4,
    },
    onSubmit: async ({ value }) => {
      try {
        await updateAssociatedConceptRepetitionsAsync({
          functionId: functionId,
          conceptId: concept.id,
          data: { repetitions: value.repetitions },
        });
      } catch (error) {
        toast.error("Failed to update repetitions");
        console.error(error);
      }
    },
  });

  useEffect(() => {
    form.setFieldValue("repetitions", concept.repetitions ?? 4);
  }, [concept.repetitions, form]);

  // Always call useSortable to satisfy React Hooks rules
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });
  let sortableProps = {};
  let dragHandle = null;
  if (draggable) {
    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };
    sortableProps = { ref: setNodeRef, style, ...attributes };
    dragHandle = (
      <div
        {...listeners}
        className="p-1 cursor-grab active:cursor-grabbing mr-2"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
    );
  } else {
    sortableProps = {};
    dragHandle = null; // No spacer for available concepts
  }
  const isDisabledAvailable = !draggable && disabled;
  const containerClass = cn(
    "flex items-center justify-between rounded-lg bg-muted px-3 py-2 border border-muted-foreground/10 hover:bg-muted-foreground/10 transition-colors",
    isDisabledAvailable && "opacity-50 cursor-not-allowed"
  );

  return (
    <div className={containerClass} {...sortableProps}>
      {dragHandle}
      <div className="flex flex-col min-w-0 flex-1">
        <span className="truncate text-sm font-medium text-foreground">
          {concept.name}
        </span>
        {concept.subtitle && (
          <span className="text-xs text-muted-foreground truncate">
            {concept.subtitle}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {draggable && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            <form.Field
              name="repetitions"
              children={(field) => (
                <div className="flex items-center gap-2">
                  <label
                    htmlFor={field.name}
                    className="text-xs text-muted-foreground"
                  >
                    # of Repetitions:
                  </label>
                  <Select
                    value={field.state.value.toString()}
                    onValueChange={(value) => {
                      field.handleChange(parseInt(value, 10));
                      form.handleSubmit();
                    }}
                    disabled={disabled}
                  >
                    <SelectTrigger id={field.name} className="w-16 h-8 text-sm">
                      <SelectValue placeholder="Reps" />
                    </SelectTrigger>
                    <SelectContent>
                      {[2, 3, 4, 5, 6].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          {num}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            />
          </form>
        )}
        <Button
          size="sm"
          variant="outline"
          className="text-xs ml-2"
          onClick={onAction}
          disabled={disabled}
        >
          {loading ? <LoadingSpinner size="sm" /> : actionLabel}
        </Button>
      </div>
    </div>
  );
};

const PREDEFINED_FLAG_ORDER = ["IN PROGRESS", "CHECK", "DONE"];
const PREDEFINED_FLAGS = ["IN PROGRESS", "CHECK", "DONE"];

// FlagFilterDropdown component moved outside
const FlagFilterDropdown: React.FC<{
  value: string | null;
  onChange: (v: string | null) => void;
  concepts: EnrichedLearningConceptRead[];
  allFlags: { id: string; name: string }[];
}> = ({ value, onChange, concepts, allFlags }) => {
  const [search, setSearch] = useState("");
  // Use allFlags for dropdown options
  const flags = allFlags;
  // Sort flags: predefined first in order, then custom alphabetically
  const sortedFlags = useMemo(() => {
    return [...flags].sort((a, b) => {
      const aIsDefault = PREDEFINED_FLAGS.includes(a.name);
      const bIsDefault = PREDEFINED_FLAGS.includes(b.name);
      if (aIsDefault && bIsDefault) {
        const aIndex = PREDEFINED_FLAG_ORDER.indexOf(a.name);
        const bIndex = PREDEFINED_FLAG_ORDER.indexOf(b.name);
        return aIndex - bIndex;
      }
      if (!aIsDefault && !bIsDefault) {
        return a.name.localeCompare(b.name);
      }
      return aIsDefault ? -1 : 1;
    });
  }, [flags]);
  const flagCounts: Record<string, number> = {};
  let unflagged = 0;
  for (const c of concepts) {
    if (c.flag_id) flagCounts[c.flag_id] = (flagCounts[c.flag_id] || 0) + 1;
    else unflagged++;
  }
  const filteredFlags = sortedFlags.filter((f) =>
    f.name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <DropdownMenu
      onOpenChange={(isOpen) => {
        if (!isOpen) setSearch("");
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-7 w-7 flex-shrink-0",
            value
              ? "text-orange-600 bg-orange-50 hover:bg-orange-100"
              : "text-muted-foreground hover:text-foreground"
          )}
          title="Filter by flag"
        >
          <Flag className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Filter by Flag</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-1">
          <Input
            placeholder="Search flags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-sm"
            autoFocus
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onChange(null)}
          className={value === null ? "bg-accent" : ""}
        >
          All Concepts ({concepts.length})
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onChange("unflagged")}
          className={value === "unflagged" ? "bg-accent" : ""}
        >
          Unflagged ({unflagged})
        </DropdownMenuItem>
        {filteredFlags.length === 0 && search && (
          <div className="px-2 py-2 text-xs text-muted-foreground">
            No flags found
          </div>
        )}
        {filteredFlags.map((flag) => (
          <DropdownMenuItem
            key={flag.id}
            onClick={() => onChange(flag.id)}
            className={value === flag.id ? "bg-accent" : ""}
          >
            {flag.name} ({flagCounts[flag.id] || 0})
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// GroupFilterDropdown component moved outside
const GroupFilterDropdown: React.FC<{
  value: string | null;
  onChange: (v: string | null) => void;
  concepts: EnrichedLearningConceptRead[];
  allGroups: GroupWithOrder[];
}> = ({ value, onChange, concepts, allGroups }) => {
  const [search, setSearch] = useState("");
  // Use allGroups for dropdown options
  const groups = useMemo(() => {
    return [...allGroups].sort((a, b) => a.name.localeCompare(b.name));
  }, [allGroups]);
  const groupCounts: Record<string, number> = {};
  let ungrouped = 0;
  for (const c of concepts) {
    if (c.group_id)
      groupCounts[c.group_id] = (groupCounts[c.group_id] || 0) + 1;
    else ungrouped++;
  }
  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <DropdownMenu
      onOpenChange={(isOpen) => {
        if (!isOpen) setSearch("");
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-7 w-7 flex-shrink-0",
            value
              ? "text-blue-600 bg-blue-50 hover:bg-blue-100"
              : "text-muted-foreground hover:text-foreground"
          )}
          title="Filter by group"
        >
          <Filter className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Filter by Group</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-1">
          <Input
            placeholder="Search groups..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-sm"
            autoFocus
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onChange(null)}
          className={value === null ? "bg-accent" : ""}
        >
          All Concepts ({concepts.length})
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onChange("ungrouped")}
          className={value === "ungrouped" ? "bg-accent" : ""}
        >
          Ungrouped ({ungrouped})
        </DropdownMenuItem>
        {filteredGroups.length === 0 && search && (
          <div className="px-2 py-2 text-xs text-muted-foreground">
            No groups found
          </div>
        )}
        {filteredGroups.map((group) => (
          <DropdownMenuItem
            key={group.id}
            onClick={() => onChange(group.id)}
            className={value === group.id ? "bg-accent" : ""}
          >
            {group.name} ({groupCounts[group.id] || 0})
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default FunctionConceptAssociations;
export { FlagFilterDropdown };
