import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { getFeatureBadgeClasses } from "@/lib/wfFeatures";
import { SubglossDisplay } from "@/components/Workspace/SubglossDisplay";
import {
  useSentencesByWordform,
  useSentencesBySubgloss,
} from "@/hooks/sentences";
import type { SentenceListTitleByWordform } from "@/types/api";

interface BulkSentenceSelectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  currentWordform?: string;
  currentSubgloss?: string;
  newValue: string;
  onConfirm: (selectedSentenceIds: string[], newValue: string) => Promise<void>;
  onBulkUpdateSuccess?: () => void;
  isUpdating?: boolean;
  initialSelectedId?: string;
}

export const BulkSentenceSelectionModal: React.FC<
  BulkSentenceSelectionModalProps
> = ({
  open,
  onOpenChange,
  projectId,
  currentWordform,
  currentSubgloss,
  newValue,
  onConfirm,
  onBulkUpdateSuccess,
  isUpdating = false,
  initialSelectedId,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [sentences, setSentences] = useState<SentenceListTitleByWordform[]>([]);

  // Parse identifier features
  const parseIdentifierFeatures = useCallback(
    (identifier: string): Array<{ key: string; value: string }> => {
      return identifier
        .split("//")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((pair) => {
          const idx = pair.indexOf(":");
          if (idx === -1) return null;
          const key = pair.slice(0, idx).trim();
          const value = pair.slice(idx + 1).trim();
          if (!key || !value || value === "na") return null;
          // Hide enc*/prc* fields when their value is '0'
          const isAffix = key.startsWith("enc") || key.startsWith("prc");
          if (isAffix && value === "0") return null;
          return { key, value };
        })
        .filter((x): x is { key: string; value: string } => !!x);
    },
    []
  );

  // Use the appropriate hook based on whether we're searching by wordform or subgloss
  const { mutateAsync: wordformMutateAsync, isError: wordformIsError } =
    useSentencesByWordform();
  const { mutateAsync: subglossMutateAsync, isError: subglossIsError } =
    useSentencesBySubgloss();

  // Fetch sentences when modal opens
  useEffect(() => {
    if (!open) return;

    const fetchSentences = async () => {
      setIsLoading(true);
      try {
        let result;
        if (currentWordform) {
          result = await wordformMutateAsync({
            projectId,
            wordform: currentWordform,
          });
        } else if (currentSubgloss) {
          result = await subglossMutateAsync({
            projectId,
            subgloss: currentSubgloss,
          });
        } else {
          console.error(
            "Either currentWordform or currentSubgloss must be provided"
          );
          return;
        }

        if (result?.data) {
          setSentences(result.data);
          if (
            initialSelectedId &&
            result.data.some((s) => s.id === initialSelectedId)
          ) {
            setSelectedIds((prev) => new Set([...prev, initialSelectedId!]));
          }
        }
      } catch (error) {
        console.error("Failed to fetch sentences:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSentences();
  }, [
    open,
    projectId,
    currentWordform,
    currentSubgloss,
    wordformMutateAsync,
    subglossMutateAsync,
    initialSelectedId,
  ]);

  // Reset selection when modal closes
  useEffect(() => {
    if (!open) {
      setSelectedIds(new Set());
      setSentences([]);
    }
  }, [open]);

  const handleSelectAll = () => {
    if (selectedIds.size === sentences.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sentences.map((s) => s.id)));
    }
  };

  const handleSelectSentence = (sentenceId: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(sentenceId)) {
      newSelected.delete(sentenceId);
    } else {
      newSelected.add(sentenceId);
    }
    setSelectedIds(newSelected);
  };

  const handleConfirm = async () => {
    if (selectedIds.size === 0) return;

    try {
      await onConfirm(Array.from(selectedIds), newValue);
      onOpenChange(false);
      onBulkUpdateSuccess?.();
    } catch (error) {
      console.error("Failed to update sentences:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Select Sentences to Update</DialogTitle>
          {(currentWordform || currentSubgloss) && (
            <div className="mt-3 space-y-3">
              {currentWordform && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground shrink-0 mt-1">
                      Current wordform:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {parseIdentifierFeatures(currentWordform).map(
                        ({ key, value }, idx) => (
                          <Badge
                            key={`${key}-${idx}`}
                            variant="secondary"
                            className={cn(
                              "font-mono text-[13px] leading-4 break-all",
                              getFeatureBadgeClasses(key)
                            )}
                          >
                            <span className="opacity-70">{key}:</span> {value}
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground shrink-0 mt-1">
                      Update to:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {parseIdentifierFeatures(newValue).map(
                        ({ key, value }, idx) => (
                          <Badge
                            key={`${key}-${idx}`}
                            variant="secondary"
                            className={cn(
                              "font-mono text-[13px] leading-4 break-all",
                              getFeatureBadgeClasses(key)
                            )}
                          >
                            <span className="opacity-70">{key}:</span> {value}
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}
              {currentSubgloss && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground shrink-0 mt-1">
                      Current subgloss:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <SubglossDisplay subgloss={currentSubgloss} />
                    </div>
                  </div>
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className="text-sm text-muted-foreground shrink-0 mt-1">
                      Update to:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <SubglossDisplay subgloss={newValue} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogHeader>

        <div className="space-y-4 flex-1 flex flex-col min-h-0">
          {/* Header with select all */}
          <div className="flex items-center justify-between border-b pb-3">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={
                  selectedIds.size === sentences.length && sentences.length > 0
                }
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">
                Select All ({sentences.length} sentences)
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              {selectedIds.size} selected
            </div>
          </div>

          {/* Loading state */}
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="sm" className="mr-2" />
              <span className="text-sm text-muted-foreground">
                Loading sentences...
              </span>
            </div>
          )}

          {/* Error state */}
          {(wordformIsError || subglossIsError) && (
            <div className="flex items-center gap-2 text-sm text-red-600 py-4">
              <AlertCircle className="h-4 w-4" />
              <span>Failed to load sentences. Please try again.</span>
            </div>
          )}

          {/* Sentences list */}
          {!isLoading && !wordformIsError && !subglossIsError && (
            <div className="flex-1 overflow-auto space-y-2 min-h-0">
              {sentences.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <p className="text-sm">No sentences found.</p>
                </div>
              ) : (
                sentences.map((sentence) => (
                  <div
                    key={sentence.id}
                    className={cn(
                      "flex items-center justify-between gap-3 p-3 border rounded-lg transition-colors",
                      "hover:bg-accent/50",
                      selectedIds.has(sentence.id) &&
                        "bg-accent border-accent-foreground/20"
                    )}
                  >
                    <Checkbox
                      checked={selectedIds.has(sentence.id)}
                      onCheckedChange={() => handleSelectSentence(sentence.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <span
                        className="block text-sm font-medium truncate"
                        title={sentence.title}
                      >
                        {sentence.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="secondary" className="text-xs">
                        {sentence.occurrences} occurrence
                        {sentence.occurrences > 1 ? "s" : ""}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end pt-4 border-t">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={selectedIds.size === 0 || isUpdating}
              >
                {isUpdating ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Update {selectedIds.size} Sentence
                    {selectedIds.size > 1 ? "s" : ""}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkSentenceSelectionModal;
