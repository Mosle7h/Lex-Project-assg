import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUpdateLinkedWords } from "@/hooks/learningConcepts";
import { useUpdateLanguagePhraseLinkedWords } from "@/hooks/languagePhrases";
import type { GraphSearchNodeType, LinkedWord } from "@/types/api";
import { Plus, X, Eye, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { LinkedWordDetailsDialog } from "./LinkedWordDetailsDialog";
import SearchLinkedWordsModal from "./LinkedWordsSearchModal";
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

type ConceptLinkedWordsProps = {
  projectType: "concept";
  conceptId: string;
  initialLinkedWords: LinkedWord[];
};
type PhraseLinkedWordsProps = {
  projectType: "phrase";
  phraseId: string;
  initialLinkedWords: LinkedWord[];
};
type LinkedWordsProps = ConceptLinkedWordsProps | PhraseLinkedWordsProps;

// Normalizes the identifier of a linked word to a string
const normalizeId = (w: LinkedWord) =>
  typeof w.identifier === "string" ? w.identifier : undefined;

export const LinkedWords: React.FC<LinkedWordsProps> = (props) => {
  const initialLinkedWords = props.initialLinkedWords;
  const [nodeType, setNodeType] = useState<GraphSearchNodeType>("lexeme");
  const [searchOpen, setSearchOpen] = useState(false);
  const [linked, setLinked] = useState<LinkedWord[]>(initialLinkedWords);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<LinkedWord | null>(null);

  const { mutateAsync: updateLinkedWordsAsync } = useUpdateLinkedWords();
  const { mutateAsync: updatePhraseLinkedWordsAsync } =
    useUpdateLanguagePhraseLinkedWords();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor)
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = linked.findIndex((w) => normalizeId(w) === active.id);
    const newIndex = linked.findIndex((w) => normalizeId(w) === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newOrderedWords = arrayMove(linked, oldIndex, newIndex);
    setLinked(newOrderedWords);

    try {
      if (props.projectType === "concept") {
        await updateLinkedWordsAsync({
          conceptId: (props as ConceptLinkedWordsProps).conceptId,
          data: { linked_words: newOrderedWords },
        });
      } else {
        await updatePhraseLinkedWordsAsync({
          phraseId: (props as PhraseLinkedWordsProps).phraseId,
          data: { linked_words: newOrderedWords },
        });
      }
    } catch {
      // Revert on failure
      setLinked(linked);
      toast.error("Failed to update linked words order");
    }
  };

  const addWord = async (w: LinkedWord) => {
    const id = normalizeId(w);
    if (!id) return;
    if (linked.some((x) => normalizeId(x) === id)) return;
    const prev = linked;
    const newItem: LinkedWord = {
      ...w,
      node_type: nodeType,
    };
    const next = [...prev, newItem];
    setLinked(next);
    try {
      if (props.projectType === "concept") {
        await updateLinkedWordsAsync({
          conceptId: (props as ConceptLinkedWordsProps).conceptId,
          data: { linked_words: next },
        });
      } else {
        await updatePhraseLinkedWordsAsync({
          phraseId: (props as PhraseLinkedWordsProps).phraseId,
          data: { linked_words: next },
        });
      }
    } catch {
      // Revert on failure
      setLinked(prev);
      toast.error("Failed to add linked word");
    }
  };

  const removeWord = async (w: LinkedWord) => {
    const id = normalizeId(w);
    const prev = linked;
    const next = prev.filter((x) => normalizeId(x) !== id);
    setLinked(next);
    try {
      if (props.projectType === "concept") {
        await updateLinkedWordsAsync({
          conceptId: (props as ConceptLinkedWordsProps).conceptId,
          data: { linked_words: next },
        });
      } else {
        await updatePhraseLinkedWordsAsync({
          phraseId: (props as PhraseLinkedWordsProps).phraseId,
          data: { linked_words: next },
        });
      }
    } catch {
      // Revert on failure
      setLinked(prev);
      toast.error("Failed to remove linked word");
    }
  };

  return (
    <Card className="py-2">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3
            className="font-semibold cursor-help text-sm md:text-base"
            title={
              props.projectType === "phrase"
                ? "Wordforms from the lexicon that are associated with this phrase. These help learners understand the vocabulary used in the phrase."
                : "Words from the lexicon that are associated with this content. These can be lexemes, wordforms, or subglosses that help learners understand key vocabulary."
            }
          >
            Linked Words
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setSearchOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </div>

        {/* Current linked list */}
        <div className="space-y-2">
          {linked.length === 0 ? (
            <div className="text-xs text-muted-foreground">
              No linked words yet.
            </div>
          ) : (
            <div className="max-h-[25vh] overflow-auto rounded border">
              <DndContext
                onDragEnd={handleDragEnd}
                sensors={sensors}
                collisionDetection={closestCenter}
              >
                <SortableContext
                  items={linked.map((w) => normalizeId(w) ?? "")}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="divide-y">
                    {linked.map((w, idx) => (
                      <SortableWordItem
                        key={normalizeId(w) ?? `item-${idx}`}
                        item={w}
                        onShowMore={(item) => {
                          setDetailsItem(item);
                          setDetailsOpen(true);
                        }}
                        onRemove={removeWord}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            </div>
          )}
        </div>

        <LinkedWordDetailsDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          item={detailsItem}
          fallbackNodeType={nodeType}
        />

        <SearchLinkedWordsModal
          open={searchOpen}
          onOpenChange={setSearchOpen}
          onAdd={addWord}
          nodeType={nodeType}
          linkedIds={new Set(linked.map((x) => normalizeId(x) ?? ""))}
          setNodeType={setNodeType}
          restrictToWordform={props.projectType === "phrase"}
        />
      </CardContent>
    </Card>
  );
};

interface WordItemProps {
  item: LinkedWord;
  onShowMore: (item: LinkedWord) => void;
  onRemove: (item: LinkedWord) => void;
}

const SortableWordItem: React.FC<WordItemProps> = ({
  item,
  onShowMore,
  onRemove,
}) => {
  const id = normalizeId(item) ?? "";
  const name =
    (item["name"] as string) ||
    (item["ar_name"] as string) ||
    (item["meaning"] as string) ||
    id;

  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between px-3 py-2 text-sm"
    >
      <div className="flex items-center min-w-0 flex-1">
        <div
          {...attributes}
          {...listeners}
          className="p-1 cursor-grab active:cursor-grabbing mr-2"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="min-w-0 w-192">
          <div className="truncate font-medium">{name}</div>
          <div className="truncate text-xs text-muted-foreground">{id}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => onShowMore(item)}>
          <Eye className="h-4 w-4 mr-1" /> Show more
        </Button>

        <Button variant="outline" size="icon" onClick={() => onRemove(item)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
};

export default LinkedWords;
