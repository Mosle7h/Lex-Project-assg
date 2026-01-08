import { useAiGraphSearch } from "@/hooks/aiGraphSearch";
import type { GraphSearchNodeType, LinkedWord } from "@/types/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { LoadingSpinner } from "../ui/loading-spinner";
import { AlertCircle, Plus, Search as SearchIcon, Eye } from "lucide-react";
import CreateWordModal from "./CreateWordModal";
import { LinkedWordDetailsDialog } from "./LinkedWordDetailsDialog";
import BulkSentenceSelectionModal from "./BulkSentenceSelectionModal";
import clsx from "clsx";

// Normalizes the identifier of a linked word to a string
const normalizeId = (w: LinkedWord) =>
  typeof w.identifier === "string" ? w.identifier : undefined;

interface SearchLinkedWordsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (item: LinkedWord) => Promise<void>;
  nodeType: GraphSearchNodeType;
  setNodeType: (nodeType: GraphSearchNodeType) => void;
  linkedIds: Set<string>;
  restrictToWordform?: boolean;
  restrictToSubgloss?: boolean;
  useSelectLabel?: boolean;
  enableBulkUpdate?: boolean;
  projectId?: string;
  currentValue?: string;
  onBulkUpdate?: (
    selectedSentenceIds: string[],
    newValue: string
  ) => Promise<void>;
  initialSelectedId?: string;
}

const SearchLinkedWordsModal: React.FC<SearchLinkedWordsModalProps> = ({
  open,
  onOpenChange,
  onAdd,
  nodeType,
  setNodeType,
  linkedIds,
  restrictToWordform,
  restrictToSubgloss,
  useSelectLabel,
  enableBulkUpdate = false,
  projectId,
  currentValue,
  onBulkUpdate,
  initialSelectedId,
}) => {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<LinkedWord[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState<LinkedWord | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isEmpty, setIsEmpty] = useState(false);
  const [updateMode, setUpdateMode] = useState<"single" | "bulk">("single");
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [selectedWordform, setSelectedWordform] = useState<string>("");
  const [selectedSubgloss, setSelectedSubgloss] = useState<string>("");

  const inputRef = useRef<HTMLInputElement>(null);
  const {
    mutateAsync: searchAsync,
    isPending: isSearching,
    isError: isSearchError,
    error: searchError,
  } = useAiGraphSearch();

  const onSearch = useCallback(() => {
    if (!term.trim()) return;
    setHasSearched(true);
    setIsEmpty(false);
    searchAsync(
      { nodeType, searchTerm: term.trim() },
      {
        onSuccess: (data) => {
          const arr = Array.isArray(data) ? (data as LinkedWord[]) : [];
          setResults(arr);
          setIsEmpty(arr.length === 0);
        },
        onError: () => {},
      }
    );
  }, [searchAsync, nodeType, term]);

  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setTerm("");
      setResults([]);
      setHasSearched(false);
      setIsEmpty(false);
    }
    if (open && restrictToWordform) {
      setNodeType("wordform");
    } else if (open && restrictToSubgloss) {
      setNodeType("subgloss");
    }
  }, [open, restrictToWordform, restrictToSubgloss, setNodeType]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle
            className="cursor-help"
            title={
              restrictToSubgloss
                ? "Search the lexicon graph to find subglosses to link."
                : restrictToWordform
                ? "Search the lexicon graph to find wordforms to link."
                : "Search the lexicon graph to find words to link. You can search for lexemes, wordforms, or subglosses depending on your needs."
            }
          >
            {"Search Graph "}
            {restrictToSubgloss
              ? "Subgloss"
              : restrictToWordform
              ? "Wordform"
              : nodeType === "lexeme"
              ? "Lexeme"
              : nodeType === "subgloss"
              ? "Subgloss"
              : nodeType === "wordform"
              ? "Wordform"
              : "Words"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {restrictToWordform || restrictToSubgloss ? null : (
              <Select
                value={nodeType}
                onValueChange={(v) => setNodeType(v as GraphSearchNodeType)}
              >
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lexeme">Lexeme</SelectItem>
                  <SelectItem value="wordform">WordForm</SelectItem>
                  <SelectItem value="subgloss">Subgloss</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Input
              ref={inputRef}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearch();
              }}
              placeholder="Search (press Enter)"
            />
            <Button variant="outline" onClick={onSearch} disabled={isSearching}>
              {isSearching ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                <SearchIcon className="h-4 w-4 mr-1" />
              )}
              Search
            </Button>
          </div>

          {enableBulkUpdate && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Update Mode:
              </span>
              <div className="flex items-center gap-1 border rounded-md p-1">
                <button
                  onClick={() => setUpdateMode("single")}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    updateMode === "single"
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent"
                  }`}
                >
                  Single
                </button>
                <button
                  onClick={() => setUpdateMode("bulk")}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    updateMode === "bulk"
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent"
                  }`}
                >
                  Bulk
                </button>
              </div>
            </div>
          )}

          {isSearchError && (
            <div className="flex items-center gap-2 text-sm text-red-600">
              <AlertCircle className="h-4 w-4" />
              {(searchError as Error)?.message ?? "Search failed"}
            </div>
          )}
          {!isSearchError && hasSearched && !isSearching && isEmpty && (
            <div className="text-sm text-muted-foreground">
              No results found
            </div>
          )}

          <div className="max-h-[60vh] overflow-auto rounded border">
            <ul className="divide-y">
              {[...results]
                .sort((a, b) => {
                  const aLinked = linkedIds.has(normalizeId(a) ?? "");
                  const bLinked = linkedIds.has(normalizeId(b) ?? "");
                  // Unlinked first, then already linked
                  return Number(aLinked) - Number(bLinked);
                })
                .map((w, idx) => {
                  const id = normalizeId(w) ?? `result-${idx}`;
                  const disabled = linkedIds.has(normalizeId(w) ?? "");
                  return (
                    <li
                      key={id}
                      className={clsx("px-3 py-2", disabled && "opacity-65")}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 w-48">
                          <div className="truncate font-medium">
                            {(w["name"] as string) ||
                              (w["ar_name"] as string) ||
                              (w["meaning"] as string) ||
                              id}
                            {disabled && (
                              <span className="text-xs text-muted-foreground">
                                {" "}
                                (Already linked)
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {id}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDetailsItem(w);
                              setDetailsOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" /> Show more
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={disabled}
                            onClick={() => {
                              if (enableBulkUpdate && updateMode === "bulk") {
                                const identifier = normalizeId(w) || "";
                                if (nodeType === "wordform") {
                                  setSelectedWordform(identifier);
                                  setSelectedSubgloss("");
                                } else if (nodeType === "subgloss") {
                                  setSelectedSubgloss(identifier);
                                  setSelectedWordform("");
                                }
                                setBulkModalOpen(true);
                              } else {
                                onAdd(w);
                              }
                            }}
                          >
                            <Plus className="h-4 w-4" />{" "}
                            {useSelectLabel ? "Select" : "Add"}
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
          {restrictToWordform &&
            hasSearched &&
            !isSearching &&
            !isSearchError && (
              <div className="flex justify-end pt-2">
                <Button
                  variant="default"
                  onClick={() => setCreateOpen(true)}
                  title="Create a new word in the lexicon if you can't find what you're looking for."
                  className="cursor-help"
                >
                  Create Word
                </Button>
              </div>
            )}
          <LinkedWordDetailsDialog
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
            item={detailsItem}
            fallbackNodeType={nodeType}
          />
          <CreateWordModal
            open={createOpen}
            onOpenChange={setCreateOpen}
            initialWord={term}
            onCreated={() => {
              // Refresh the search results after creation
              if (term.trim()) onSearch();
            }}
          />
          {enableBulkUpdate && projectId && onBulkUpdate && currentValue && (
            <BulkSentenceSelectionModal
              open={bulkModalOpen}
              onOpenChange={setBulkModalOpen}
              projectId={projectId}
              currentWordform={
                nodeType === "wordform" ? currentValue : undefined
              }
              currentSubgloss={
                nodeType === "subgloss" ? currentValue : undefined
              }
              newValue={selectedWordform || selectedSubgloss || ""}
              initialSelectedId={initialSelectedId}
              onConfirm={async (selectedSentenceIds, newValue) => {
                await onBulkUpdate(selectedSentenceIds, newValue);
              }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SearchLinkedWordsModal;
