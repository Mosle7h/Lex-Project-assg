import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { EnrichedLearningConceptRead } from "@/types/api";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";

interface DraggableConceptItemProps {
  concept: EnrichedLearningConceptRead;
  isSelected?: boolean;
  searchTerm?: string;
  onSelect?: (conceptId: string | null) => void;
  isDragOverlay?: boolean;
  isFocused?: boolean;
  isKeyboardNavigating?: boolean;
  className?: string;
}

export const DraggableConceptItem: React.FC<DraggableConceptItemProps> = ({
  concept,
  isSelected = false,
  searchTerm = "",
  onSelect,
  isDragOverlay = false,
  isFocused = false,
  isKeyboardNavigating = false,
  className,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `concept-${concept.id}`,
      data: {
        type: "concept",
        concept,
      },
    });

  const style = {
    transform: CSS.Translate.toString(transform),
  };

  const handleClick = (e: React.MouseEvent) => {
    // Don't trigger selection if clicking on drag handle
    if ((e.target as HTMLElement).closest("[data-drag-handle]")) {
      return;
    }

    if (onSelect) {
      onSelect(isSelected ? null : concept.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center p-2 rounded-md cursor-pointer transition-colors group",
        "hover:bg-muted/30",
        isSelected && "bg-blue-50 border border-blue-200",
        isFocused &&
          isKeyboardNavigating &&
          "ring-2 ring-blue-500 ring-offset-1",
        isDragging && "opacity-50",
        isDragOverlay && "shadow-lg border border-blue-300 bg-white",
        className
      )}
      onClick={handleClick}
      tabIndex={isFocused ? 0 : -1}
    >
      {/* Drag Handle */}
      <div
        {...listeners}
        {...attributes}
        data-drag-handle
        className={cn(
          "flex items-center justify-center w-4 h-4 mr-2 cursor-grab active:cursor-grabbing",
          "text-muted-foreground hover:text-foreground",
          "opacity-0 group-hover:opacity-100 transition-opacity",
          isDragOverlay && "opacity-100"
        )}
        title="Drag to reorder"
      >
        <GripVertical className="h-3 w-3" />
      </div>

      {/* Concept Content */}
      <div className="flex-1">
        <div className={cn(designTokens.typography.body, "text-foreground")}>
          {/* Highlight search term */}
          {searchTerm ? (
            <HighlightedText text={concept.name} highlight={searchTerm} />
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
