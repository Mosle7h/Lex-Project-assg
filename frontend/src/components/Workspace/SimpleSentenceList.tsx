import React, { useMemo, useRef } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { SentenceFlagRead, SentenceListItem } from "@/types/api";
import { designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { Badge } from "../ui/badge";

interface SimpleSentenceListProps {
  sentences: SentenceListItem[];
  flags: SentenceFlagRead[];
  searchTerm: string;
  flagSearch?: string | null;
  className?: string;
  restrictToIds?: string[] | null;
  hasAdvancedSearch?: boolean;
  isSearching?: boolean;
  mismatchedSentenceIds?: Set<string>;
}

export const SimpleSentenceList: React.FC<SimpleSentenceListProps> = ({
  sentences,
  flags,
  searchTerm,
  flagSearch,
  className,
  restrictToIds,
  hasAdvancedSearch = false,
  isSearching = false,
  mismatchedSentenceIds = new Set(),
}) => {
  const { projectId } = useParams({ from: "/sentence-projects/$projectId" });
  const { sentenceId: selectedSentenceId } = useSearch({
    from: "/sentence-projects/$projectId",
  });
  const navigate = useNavigate();

  // Filter and sort sentences
  const filteredSentences = useMemo(() => {
    let base = sentences;

    // Apply advanced search filter first if we have search results
    if (restrictToIds !== null && restrictToIds !== undefined) {
      if (restrictToIds.length === 0) {
        // Advanced search returned no results, so return empty array
        return [];
      } else {
        // Advanced search returned specific IDs, filter to those
        const allow = new Set(restrictToIds);
        base = base.filter((s) => allow.has(s.id));
      }
    }

    // Apply title search filter
    let filtered = base.filter((sentence) =>
      sentence.title.toLowerCase().includes(searchTerm.trim().toLowerCase())
    );

    if (flagSearch) {
      if (flagSearch === "unflagged") {
        filtered = filtered.filter((sentence) => !sentence.flag_id);
      } else {
        filtered = filtered.filter(
          (sentence) => sentence.flag_id === flagSearch
        );
      }
    }

    return filtered.sort((a, b) => a.title.localeCompare(b.title));
  }, [sentences, searchTerm, flagSearch, restrictToIds]);

  // Virtualizer setup
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: filteredSentences.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 52,
    overscan: 1,
    getItemKey: (index) => filteredSentences[index]?.id ?? index,
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;

    // Only act when the list container itself is focused
    if (e.currentTarget !== e.target) return;

    e.preventDefault();

    const currentIndex = filteredSentences.findIndex(
      (s) => s.id === selectedSentenceId
    );

    if (currentIndex === -1) return; // Only allow if something is selected

    let nextIndex = currentIndex;

    if (e.key === "ArrowDown") {
      nextIndex =
        currentIndex === -1
          ? 0
          : Math.min(currentIndex + 1, filteredSentences.length - 1);
    } else if (e.key === "ArrowUp") {
      nextIndex =
        currentIndex === -1
          ? filteredSentences.length - 1
          : Math.max(currentIndex - 1, 0);
    }

    const nextSentence = filteredSentences[nextIndex];
    if (!nextSentence) return;

    navigate({
      to: "/sentence-projects/$projectId",
      params: { projectId },
      search: (prev) => ({ ...prev, sentenceId: nextSentence.id }),
    });

    // Ensure the item is visible
    rowVirtualizer.scrollToIndex(nextIndex, {
      align: "auto",
      behavior: "smooth",
    });
  };

  // Determine the current state and appropriate messaging
  const getEmptyStateMessage = () => {
    // Searching state
    if (isSearching) {
      return {
        title: "Searching...",
        description: "Finding sentences that match your criteria",
        icon: (
          <div className="h-12 w-12 text-muted-foreground/50 mb-4 flex items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-blue-600" />
          </div>
        ),
      };
    }

    const hasTextSearch = searchTerm.trim().length > 0;
    const hasFlagFilter = !!flagSearch;
    const hasAdvancedFilter = hasAdvancedSearch && restrictToIds !== null;
    const hasAnyFilter = hasTextSearch || hasFlagFilter || hasAdvancedFilter;

    // No filters applied - show default empty state
    if (!hasAnyFilter) {
      return {
        title: "No sentences yet",
        description: "Sentences will appear here when imported",
        icon: (
          <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
        ),
      };
    }

    // Advanced search returned no results
    if (hasAdvancedFilter && restrictToIds?.length === 0) {
      return {
        title: "No sentences match your advanced search",
        description:
          "Try adjusting your search criteria in the Advanced Search modal",
        icon: (
          <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
        ),
      };
    }

    // Build description for regular filters
    const filterTypes = [];
    if (hasTextSearch) filterTypes.push("search term");
    if (hasFlagFilter) filterTypes.push("flag filter");
    if (hasAdvancedFilter) filterTypes.push("advanced filters");

    const filterText = filterTypes.join(" and ");

    return {
      title: "No sentences found",
      description: `No sentences match your ${filterText}. Try different criteria.`,
      icon: (
        <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
      ),
    };
  };

  if (filteredSentences.length === 0) {
    const emptyState = getEmptyStateMessage();
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6">
        {emptyState.icon}
        <div
          className={cn(
            designTokens.typography.body,
            "text-muted-foreground mb-2"
          )}
        >
          {emptyState.title}
        </div>
        <div
          className={cn(
            designTokens.typography.caption,
            "text-muted-foreground max-w-xs"
          )}
        >
          {emptyState.description}
        </div>
      </div>
    );
  }

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div
      ref={parentRef}
      className={cn("flex-1 overflow-y-auto", className)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div
        className="relative w-full p-2"
        style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
      >
        <div
          className="absolute top-2 left-2 right-2"
          style={{ transform: `translateY(${virtualItems[0]?.start ?? 0}px)` }}
        >
          {virtualItems.map((virtualRow) => {
            const sentence = filteredSentences[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                data-index={virtualRow.index}
                className="mb-1"
              >
                <SentenceItem
                  sentence={sentence}
                  flags={flags}
                  isSelected={selectedSentenceId === sentence.id}
                  projectId={projectId}
                  searchTerm={searchTerm}
                  hasMismatch={mismatchedSentenceIds.has(sentence.id)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const DEFAULT_FLAG_COLORS: Record<string, string> = {
  "IN PROGRESS": "bg-yellow-100 text-yellow-800 border-yellow-300",
  CHECK: "bg-orange-100 text-orange-800 border-orange-300",
  DONE: "bg-green-100 text-green-800 border-green-300",
};

const SentenceItem: React.FC<{
  sentence: SentenceListItem;
  flags: SentenceFlagRead[];
  isSelected: boolean;
  projectId: string;
  searchTerm: string;
  hasMismatch: boolean;
}> = ({ sentence, flags, isSelected, projectId, searchTerm, hasMismatch }) => {
  const flag = flags.find((f) => f.id === sentence.flag_id);
  const flagName = flag?.name;

  const getFlagDisplay = (flagName?: string) => {
    if (!flagName) return null;

    return {
      variant: "secondary" as const,
      className:
        DEFAULT_FLAG_COLORS[flagName] ??
        "bg-blue-100 text-blue-800 border-blue-300",
      label: flagName,
    };
  };

  const flagDisplay = getFlagDisplay(flagName);
  const title = sentence.title;

  return (
    <div className="relative rounded-md">
      <Link
        to="/sentence-projects/$projectId"
        params={{ projectId }}
        search={(prev) => ({
          ...prev,
          sentenceId: isSelected ? undefined : sentence.id,
        })}
        preload="intent"
        tabIndex={-1}
        onClick={(e) => {
          const list = e.currentTarget.closest("[tabindex='0']");
          if (list && list instanceof HTMLElement) {
            list.focus();
          }
        }}
        className={cn(
          "flex items-center gap-2 px-2 py-2 rounded-md transition-colors focus:outline-none",
          // Base hover and focus states
          !isSelected && "hover:bg-accent/50 focus:bg-accent/50",
          // Selection states
          isSelected &&
            !hasMismatch &&
            "bg-accent border border-accent-foreground/20",
          isSelected && hasMismatch && "bg-orange-100 border border-orange-300",
          // Mismatch states
          hasMismatch &&
            !isSelected &&
            "bg-orange-50 hover:bg-orange-100 focus:bg-orange-100"
        )}
      >
        {flagDisplay && (
          <Badge
            variant={flagDisplay.variant}
            className={cn(
              "rounded-full px-2 py-0 text-xs font-medium border",
              flagDisplay.className
            )}
          >
            {flagDisplay.label}
          </Badge>
        )}
        <div className="flex-1 min-w-0">
          <div
            className={cn(
              "w-full text-sm font-medium truncate",
              /[\u0600-\u06FF]/.test(title)
                ? "text-right text-base"
                : "text-left"
            )}
            dir={/[\u0600-\u06FF]/.test(title) ? "rtl" : undefined}
          >
            <HighlightedText text={title} highlight={searchTerm} />
          </div>
        </div>
      </Link>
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
