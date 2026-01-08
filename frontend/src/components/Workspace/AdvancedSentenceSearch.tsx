import React from "react";
import { Filter, X, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SentenceSearchFilters } from "@/types/api";

interface AdvancedSentenceSearchProps {
  filters: SentenceSearchFilters;
  lastSearchFilters: SentenceSearchFilters;
  onFiltersChange: (filters: SentenceSearchFilters) => void;
  onSearch: (customFilters?: SentenceSearchFilters) => void;
  onClear: () => void;
  isSearching?: boolean;
  hasSearched?: boolean;
  className?: string;
  showOnlyMismatched?: boolean;
  unmatchedLexemeCount?: number;
  onToggleMismatched?: () => void;
}

export const AdvancedSentenceSearch: React.FC<AdvancedSentenceSearchProps> = ({
  filters,
  lastSearchFilters,
  onFiltersChange,
  onSearch,
  onClear,
  isSearching = false,
  hasSearched = false,
  className,
  showOnlyMismatched = false,
  unmatchedLexemeCount,
  onToggleMismatched,
}) => {
  const [open, setOpen] = React.useState(false);

  // Helper function to validate UUID format
  const isValidUUID = (uuid: string): boolean => {
    if (!uuid || uuid.trim() === "") return true; // Empty is valid (optional field)
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  };
  // Helper to count active filters (for current form state)
  const activeFilterCount =
    Object.values(filters).filter((v) => v && v.trim() !== "").length +
    (showOnlyMismatched ? 1 : 0);

  // Helper to count last searched filters (for badge display)
  const lastSearchFilterCount =
    Object.values(lastSearchFilters).filter((v) => v && v.trim() !== "")
      .length + (showOnlyMismatched ? 1 : 0);

  // Check if there are any validation errors
  const hasValidationErrors =
    filters.linked_concept_id && !isValidUUID(filters.linked_concept_id);

  const updateFilter = (key: keyof SentenceSearchFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value || undefined,
    });
  };

  const removeFilterAndSearch = (key: keyof SentenceSearchFilters) => {
    const newFilters = {
      ...filters,
      [key]: undefined,
    };
    onFiltersChange(newFilters);

    // Check if there are validation errors after removing this filter
    const hasValidationErrorsAfterRemoval =
      newFilters.linked_concept_id &&
      !isValidUUID(newFilters.linked_concept_id);

    // Only trigger search if no validation errors
    if (!hasValidationErrorsAfterRemoval) {
      // Pass the new filters directly to the search function
      onSearch(newFilters);
    }
  };

  const filterLabels: Record<keyof SentenceSearchFilters, string> = {
    words_wordform: "Wordform",
    words_subgloss: "Subgloss",
    words_meaning: "Meaning",
    english_variant: "English",
    linked_topic: "Topic",
    linked_concept_id: "Concept ID",
    arabic_wordform: "AR Wordform",
    arabic_subgloss: "AR Subgloss",
    arabic_meaning: "AR Meaning",
  };

  const handleSearch = () => {
    onSearch();
    setOpen(false); // Close modal after search
  };

  const handleClear = () => {
    onClear();
  };

  return (
    <div className={cn("mt-3", className)}>
      {/* Active Filter Badges Display - Only show after search has been applied */}
      {hasSearched && lastSearchFilterCount > 0 && (
        <div className="mb-2 flex flex-wrap gap-1 max-w-full">
          {Object.entries(lastSearchFilters).map(([key, value]) => {
            if (!value || value.trim() === "") return null;

            return (
              <Badge
                key={key}
                variant="outline"
                className="h-6 gap-1 text-xs inline-flex items-center max-w-full overflow-hidden min-w-0"
              >
                <span className="font-medium">
                  {filterLabels[key as keyof SentenceSearchFilters]}:
                </span>
                <span
                  className={cn(
                    "truncate max-w-[10rem] flex-1 min-w-0 whitespace-nowrap",
                    /[\u0600-\u06FF]/.test(value) ? "text-right" : "text-left"
                  )}
                  dir={/[\u0600-\u06FF]/.test(value) ? "rtl" : undefined}
                  title={value}
                >
                  {value}
                </span>
                <button
                  onClick={() =>
                    removeFilterAndSearch(key as keyof SentenceSearchFilters)
                  }
                  className="ml-1 hover:bg-destructive/20 rounded-full p-0.5 flex-shrink-0"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </Badge>
            );
          })}
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Dialog Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <div className="flex items-center justify-between">
          <DialogTrigger asChild>
            <button
              className={cn(
                "flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer",
                (hasSearched && lastSearchFilterCount > 0) || showOnlyMismatched
                  ? "text-blue-600 hover:text-blue-700"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Filter className="h-4 w-4" />
              Filters
              {((hasSearched && lastSearchFilterCount > 0) ||
                showOnlyMismatched) && (
                <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                  {lastSearchFilterCount}
                </Badge>
              )}
            </button>
          </DialogTrigger>
          {(unmatchedLexemeCount ?? 0) > 0 && onToggleMismatched && (
            <button
              onClick={onToggleMismatched}
              className={cn(
                "flex items-center h-5 gap-1.5 px-2 border rounded-md text-xs transition-colors self-end flex-shrink-0",
                showOnlyMismatched
                  ? "bg-yellow-100 border-yellow-300"
                  : "bg-yellow-50 border-yellow-200 hover:bg-yellow-100"
              )}
            >
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="font-medium text-yellow-800">
                {unmatchedLexemeCount as number} lexeme
                {(unmatchedLexemeCount as number) > 1 ? "s" : ""} mismatch
                {(unmatchedLexemeCount as number) > 1 ? "es" : ""}
              </span>
              {showOnlyMismatched && (
                <X className="h-3 w-3 text-yellow-600 ml-1" />
              )}
            </button>
          )}
        </div>

        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Advanced Sentence Search</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Words Section */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                Sentence Words
              </Label>
              <div className="grid grid-cols-12 gap-3 items-center">
                <Label className="col-span-4 text-xs text-muted-foreground">
                  Wordform
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Wordform contains..."
                  value={filters.words_wordform ?? ""}
                  onChange={(e) =>
                    updateFilter("words_wordform", e.target.value)
                  }
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  Subgloss
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Subgloss contains..."
                  value={filters.words_subgloss ?? ""}
                  onChange={(e) =>
                    updateFilter("words_subgloss", e.target.value)
                  }
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  Meaning
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Meaning contains..."
                  value={filters.words_meaning ?? ""}
                  onChange={(e) =>
                    updateFilter("words_meaning", e.target.value)
                  }
                />
              </div>
            </div>

            {/* English & Links Section */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                English & Links
              </Label>
              <div className="grid grid-cols-12 gap-3 items-center">
                <Label className="col-span-4 text-xs text-muted-foreground">
                  English
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="English sentence contains..."
                  value={filters.english_variant ?? ""}
                  onChange={(e) =>
                    updateFilter("english_variant", e.target.value)
                  }
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  Linked Topic
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Linked topic (exact match)..."
                  value={filters.linked_topic ?? ""}
                  onChange={(e) => updateFilter("linked_topic", e.target.value)}
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  Concept UUID
                </Label>
                <div className="col-span-8 space-y-1">
                  <Input
                    placeholder="Linked concept UUID (exact match)..."
                    value={filters.linked_concept_id ?? ""}
                    onChange={(e) =>
                      updateFilter("linked_concept_id", e.target.value)
                    }
                    className={cn(
                      filters.linked_concept_id &&
                        !isValidUUID(filters.linked_concept_id)
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                        : ""
                    )}
                  />
                  {filters.linked_concept_id &&
                    !isValidUUID(filters.linked_concept_id) && (
                      <p className="text-xs text-red-600">
                        Please enter a valid UUID format (e.g.,
                        123e4567-e89b-12d3-a456-426614174000)
                      </p>
                    )}
                </div>
              </div>
            </div>

            {/* Arabic Section */}
            <div>
              <Label className="text-sm font-medium mb-3 block">
                Arabic Variants
              </Label>
              <div className="grid grid-cols-12 gap-3 items-center">
                <Label className="col-span-4 text-xs text-muted-foreground">
                  AR Wordform
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Arabic wordform contains..."
                  value={filters.arabic_wordform ?? ""}
                  onChange={(e) =>
                    updateFilter("arabic_wordform", e.target.value)
                  }
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  AR Subgloss
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Arabic subgloss contains..."
                  value={filters.arabic_subgloss ?? ""}
                  onChange={(e) =>
                    updateFilter("arabic_subgloss", e.target.value)
                  }
                />

                <Label className="col-span-4 text-xs text-muted-foreground">
                  AR Meaning
                </Label>
                <Input
                  className="col-span-8"
                  placeholder="Arabic meaning contains..."
                  value={filters.arabic_meaning ?? ""}
                  onChange={(e) =>
                    updateFilter("arabic_meaning", e.target.value)
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t">
            <div className="flex items-center justify-between w-full">
              <Button
                variant="outline"
                onClick={handleClear}
                disabled={isSearching}
              >
                Clear All
              </Button>

              <div className="flex items-center gap-2">
                {isSearching && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="h-3 w-3 animate-spin rounded-full border-2 border-muted border-t-blue-600" />
                    Searching...
                  </div>
                )}
                <span className="text-xs text-muted-foreground">
                  {activeFilterCount > 0
                    ? `${activeFilterCount} filter${
                        activeFilterCount > 1 ? "s" : ""
                      } applied`
                    : "Set filters to search"}
                </span>
                <Button
                  onClick={handleSearch}
                  disabled={
                    isSearching ||
                    activeFilterCount === 0 ||
                    !!hasValidationErrors
                  }
                >
                  {isSearching ? "Searching..." : "Search"}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
