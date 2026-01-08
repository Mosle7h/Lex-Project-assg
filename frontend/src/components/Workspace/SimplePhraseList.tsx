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
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui";
import { Badge } from "../ui/badge";
import type {
  PhraseGroupRead,
  LanguagePhraseRead,
  PhraseFlagRead,
} from "@/types/api";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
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
import { CSS } from "@dnd-kit/utilities";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useUpdatePhraseGroupOrder } from "@/hooks/phraseGroups";
import { useUpdateLanguagePhraseOrder } from "@/hooks/languagePhrases";

interface SimplePhraseListProps {
  groups: PhraseGroupRead[];
  flags?: PhraseFlagRead[];
  phrases: LanguagePhraseRead[];
  projectId: string;
  selectedPhraseId?: string;
  searchGroupTerm: string;
  searchPhraseTerm: string;
  selectedGroupId: string | "ungrouped" | null;
  setSelectedGroupId: (groupId: string | "ungrouped" | null) => void;
  onAddGroup: () => void;
  onAddPhrase: (groupId: string | "ungrouped" | null) => void;
  className?: string;
  viewMode: "groups" | "all";
  setViewMode: (mode: "groups" | "all") => void;
}

export const SimplePhraseList: React.FC<SimplePhraseListProps> = ({
  groups,
  phrases,
  projectId,
  selectedPhraseId,
  searchGroupTerm,
  searchPhraseTerm,
  selectedGroupId,
  setSelectedGroupId,
  onAddGroup,
  onAddPhrase,
  className,
  viewMode,
  setViewMode,
  flags,
}) => {
  // projectId and selectedPhraseId provided via props

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const { mutateAsync: updateGroupAsync } = useUpdatePhraseGroupOrder();
  const { mutateAsync: updatePhraseOrderAsync } =
    useUpdateLanguagePhraseOrder();

  const selectedGroup =
    selectedGroupId === "ungrouped"
      ? { id: "ungrouped", name: "Ungrouped" }
      : groups.find((g) => g.id === selectedGroupId);

  const phrasesToShow = useMemo(() => {
    if (viewMode === "all") return phrases;
    if (selectedGroupId === "ungrouped")
      return phrases.filter((p) => !p.group_id);
    return phrases.filter((p) => p.group_id === selectedGroupId);
  }, [phrases, viewMode, selectedGroupId]);

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(searchGroupTerm.trim().toLowerCase())
  );
  const sortedGroups = filteredGroups.sort(
    (a, b) => a.order_index - b.order_index
  );

  const filteredPhrases = phrasesToShow.filter((phrase) => {
    const matchesSearch = phrase.gloss
      .toLowerCase()
      .includes(searchPhraseTerm.trim().toLowerCase());
    // no flag filter logic defined for phrases yet; keep all
    return matchesSearch;
  });

  const groupOrderIndexMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const group of groups) map[group.id] = group.order_index;
    return map;
  }, [groups]);

  const sortedPhrases = filteredPhrases.slice().sort((a, b) => {
    const aGroupIndex = a.group_id
      ? groupOrderIndexMap[a.group_id] ?? Infinity
      : -Infinity;
    const bGroupIndex = b.group_id
      ? groupOrderIndexMap[b.group_id] ?? Infinity
      : -Infinity;
    if (aGroupIndex !== bGroupIndex) return aGroupIndex - bGroupIndex;
    return a.order_index - b.order_index;
  });

  const handleDragEndGroup = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedGroups.findIndex((g) => g.id === active.id);
    const newIndex = sortedGroups.findIndex((g) => g.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const newOrdered = arrayMove(sortedGroups, oldIndex, newIndex);
    const moved = newOrdered[newIndex];
    const prev = newOrdered[newIndex - 1];
    const next = newOrdered[newIndex + 1];
    let order_index: number;
    if (!prev) order_index = (next?.order_index ?? 0) / 2;
    else if (!next) order_index = prev.order_index + 10.0;
    else order_index = (prev.order_index + next.order_index) / 2;
    try {
      await updateGroupAsync({ id: moved.id, order_index });
    } catch {
      toast.error("Failed to update group order");
    }
  };

  const handleDragEndPhrase = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sortedPhrases.findIndex((p) => p.id === active.id);
    const newIndex = sortedPhrases.findIndex((p) => p.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const newOrdered = arrayMove(sortedPhrases, oldIndex, newIndex);
    const moved = newOrdered[newIndex];
    const prev = newOrdered[newIndex - 1];
    const next = newOrdered[newIndex + 1];
    let order_index: number;
    if (!prev) order_index = (next?.order_index ?? 0) / 2;
    else if (!next) order_index = prev.order_index + 10.0;
    else order_index = (prev.order_index + next.order_index) / 2;
    try {
      await updatePhraseOrderAsync({
        phraseId: moved.id,
        data: { order_index },
      });
    } catch {
      toast.error("Failed to update phrase order");
    }
  };

  return (
    <div className={cn("flex flex-col flex-1 overflow-x-hidden", className)}>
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
              : "All Phrases"}
          </span>
        </div>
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
                <span>All Phrases</span>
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
            }}
            className="text-xs"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Groups
          </Button>
        )}
      </div>

      <div className="p-2 flex-1 max-w-full overflow-x-hidden overflow-y-scroll">
        {!selectedGroup && viewMode === "all" ? (
          sortedPhrases.length === 0 ? (
            searchPhraseTerm ? (
              <EmptyState
                message="No phrases found"
                subtext={`No matches for "${searchPhraseTerm}"`}
                onAdd={() => onAddPhrase(null)}
                addLabel="Add Phrase"
              />
            ) : (
              <EmptyState
                message="No phrases in this project"
                subtext="Start by creating your first phrase"
                onAdd={() => onAddPhrase(null)}
                addLabel="Add Phrase"
              />
            )
          ) : (
            <div className="space-y-1">
              {sortedPhrases.map((phrase) => (
                <PhraseItem
                  key={phrase.id}
                  id={phrase.id}
                  phrase={phrase}
                  isSelected={selectedPhraseId === phrase.id}
                  projectId={projectId}
                  searchTerm={searchPhraseTerm}
                  noDrag
                />
              ))}
            </div>
          )
        ) : !selectedGroup ? (
          <div className="space-y-2">
            <GroupCard
              id="ungrouped"
              group={{ name: "Ungrouped", id: "ungrouped" }}
              onClick={() => setSelectedGroupId("ungrouped")}
              isDraggable={false}
            />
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
        ) : sortedPhrases.length === 0 ? (
          searchPhraseTerm ? (
            <EmptyState
              message="No phrases found"
              subtext={`No matches for "${searchPhraseTerm}"`}
              onAdd={() => onAddPhrase(selectedGroupId)}
              addLabel="Add Phrase"
            />
          ) : (
            <EmptyState
              message="No phrases in this group"
              subtext="Start by creating your first phrase"
              onAdd={() => onAddPhrase(selectedGroupId)}
              addLabel="Add Phrase"
            />
          )
        ) : (
          <div className="space-y-1">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEndPhrase}
            >
              <SortableContext
                items={sortedPhrases.map((p) => p.id)}
                strategy={verticalListSortingStrategy}
              >
                {sortedPhrases.map((phrase) => (
                  <PhraseItem
                    key={phrase.id}
                    id={phrase.id}
                    phrase={phrase}
                    isSelected={selectedPhraseId === phrase.id}
                    projectId={projectId}
                    searchTerm={searchPhraseTerm}
                    flags={flags}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        )}
      </div>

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
            onClick={() => onAddPhrase(selectedGroupId)}
            className="w-full"
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create New Phrase</span>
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
  const style = { transform: CSS.Translate.toString(transform), transition };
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

const PhraseItem: React.FC<{
  id: string;
  phrase: LanguagePhraseRead;
  isSelected: boolean;
  searchTerm: string;
  projectId: string;
  noDrag?: boolean;
  flags?: PhraseFlagRead[];
}> = ({ id, phrase, isSelected, searchTerm, projectId, noDrag, flags }) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id, disabled: !!noDrag });
  const style = { transform: CSS.Translate.toString(transform), transition };
  const flag = flags?.find((f) => f.id === phrase.flag_id);
  const flagName = flag?.name;
  const getFlagDisplay = (name?: string) => {
    if (!name) return null;
    const DEFAULT_FLAG_COLORS: Record<string, string> = {
      "IN PROGRESS": "bg-yellow-100 text-yellow-800 border-yellow-300",
      CHECK: "bg-orange-100 text-orange-800 border-orange-300",
      DONE: "bg-green-100 text-green-800 border-green-300",
    };
    return {
      className:
        DEFAULT_FLAG_COLORS[name] ??
        "bg-blue-100 text-blue-800 border-blue-300",
      label: name,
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
        to="/phrase-projects/$projectId"
        params={{ projectId }}
        search={(prev: Record<string, unknown>) => ({
          ...prev,
          phraseId: isSelected ? undefined : phrase.id,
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
            variant="secondary"
            className={cn(
              "rounded-full px-2 py-0.5 text-xs font-medium border",
              flagDisplay.className
            )}
          >
            {flagDisplay.label}
          </Badge>
        )}
        <div className="w-full text-sm font-medium truncate">
          <HighlightedText text={phrase.gloss} highlight={searchTerm} />
        </div>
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

export const HighlightedText: React.FC<{ text: string; highlight: string }> = ({
  text,
  highlight,
}) => {
  if (!highlight) return <>{text}</>;
  const parts = text.split(new RegExp(`(${highlight})`, "gi"));
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark key={idx} className="bg-yellow-200 text-yellow-900 rounded">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
};
