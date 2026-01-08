import React, {
  useState,
  useMemo,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Flag,
  ChevronDown,
  Trash2,
  Check,
  Plus,
  Edit3,
  Eye,
  Hash,
  BookOpen,
  Languages,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { SentenceFlagRead, SentenceWithContentRead } from "@/types/api";
import ArabicVariationsEditor from "./ArabicVariationsEditor";
import { useNavigate, useBlocker } from "@tanstack/react-router";
import {
  useUpdateSentenceTitle,
  useUpdateSentenceFlag,
  useDeleteSentence,
  useUpdateSentenceEnglishVariations,
} from "@/hooks/sentences";
import EditEnglishVariationDialog from "./EditEnglishVariationDialog";
import SentenceWordsEditor from "./SentenceWordsEditor";

interface SentenceEditorProps {
  sentenceId: string;
  sentence: SentenceWithContentRead;
  flags: SentenceFlagRead[];
  className?: string;
}

// Word interface for sentence words and Arabic variations
interface Word {
  wordform?: string;
  subgloss?: string;
  metadata?: {
    meaning?: string;
    punctuation_after?: string;
  };
  wf_identifier?: string;
}

// Dialog interface
interface DialogMessage {
  speaker: string;
  message: string;
  identifier: string;
}

interface DialogData {
  messages: DialogMessage[];
  identifier: string;
  [key: string]: unknown;
}

const titleClassName =
  "text-lg md:text-2xl font-bold cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors truncate max-w-xl";

export const SentenceEditor: React.FC<SentenceEditorProps> = ({
  sentenceId,
  sentence,
  flags,
  className,
}) => {
  const navigate = useNavigate();
  const [title, setTitle] = useState(sentence.title);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const lastSavedTitleRef = useRef<string>(sentence.title);

  // State for editable fields
  const isArabicTitle = useMemo(() => /[\u0600-\u06FF]/.test(title), [title]);
  const [englishVariations, setEnglishVariations] = useState<string[]>(
    sentence.english_variations || []
  );

  // Mutations
  const { mutateAsync: updateTitleAsync } = useUpdateSentenceTitle();
  const { mutateAsync: updateFlagAsync, isPending: isUpdatingFlag } =
    useUpdateSentenceFlag();
  const { mutateAsync: deleteSentenceAsync, isPending: isDeleting } =
    useDeleteSentence();
  const { mutateAsync: updateEnglishAsync, isPending: isUpdatingEnglish } =
    useUpdateSentenceEnglishVariations();

  const [flagSearch, setFlagSearch] = useState("");
  const [currentFlagId, setCurrentFlagId] = useState<string | null>(
    sentence.flag_id ?? null
  );
  const lastSavedFlagRef = useRef<string | null>(sentence.flag_id ?? null);

  // Modals state
  const [showAddEnglish, setShowAddEnglish] = useState(false);
  const [showEditEnglish, setShowEditEnglish] = useState<{
    index: number;
    value: string;
  } | null>(null);
  const [englishInput, setEnglishInput] = useState("");
  const [showDialogsModal, setShowDialogsModal] = useState(false);

  useEffect(() => {
    setCurrentFlagId(sentence.flag_id ?? null);
    lastSavedFlagRef.current = sentence.flag_id ?? null;
  }, [sentence.flag_id]);

  const selectedFlag = useMemo(
    () => flags.find((f) => f.id === currentFlagId) ?? null,
    [flags, currentFlagId]
  );

  const filteredFlags = useMemo(() => {
    const predefined = ["IN PROGRESS", "CHECK", "DONE"];
    const isDefault = (n: string) => predefined.includes(n);
    const matches = flags.filter((f) =>
      f.name.toLowerCase().includes(flagSearch.toLowerCase())
    );
    const defaults = matches
      .filter((f) => isDefault(f.name))
      .sort((a, b) => predefined.indexOf(a.name) - predefined.indexOf(b.name));
    const customs = matches
      .filter((f) => !isDefault(f.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { defaults, customs };
  }, [flags, flagSearch]);

  // Focus when editing starts
  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
    }
  }, [isEditingTitle]);

  // Unsaved navigation blocker (only when editing the title)
  const { proceed, reset, status } = useBlocker({
    shouldBlockFn: () => isEditingTitle,
    withResolver: true,
    enableBeforeUnload: () => isEditingTitle,
  });

  const handleSaveTitle = useCallback(async () => {
    const next = title.trim() === "" ? "Untitled Sentence" : title.trim();
    if (next === lastSavedTitleRef.current) {
      setIsEditingTitle(false);
      return;
    }
    try {
      await updateTitleAsync({
        id: sentenceId,
        data: { title: next },
      });
      lastSavedTitleRef.current = next;

      if (next !== title) {
        setTitle(next);
      }
    } catch (error) {
      console.error("Failed to update title:", error);
      toast.error("Failed to update title");
    } finally {
      setIsEditingTitle(false);
    }
  }, [updateTitleAsync, sentenceId, title]);

  const handleFlagChange = async (nextFlagId: string | null) => {
    if (nextFlagId === lastSavedFlagRef.current) return;
    setFlagSearch("");
    try {
      await updateFlagAsync({
        id: sentenceId,
        data: { flag_id: nextFlagId },
      });
      setCurrentFlagId(nextFlagId);
      lastSavedFlagRef.current = nextFlagId;
    } catch (error) {
      console.error("Failed to update flag:", error);
      toast.error("Failed to update flag");
    }
  };

  const handleDeleteSentence = async () => {
    try {
      await deleteSentenceAsync({
        sentenceId,
        projectId: sentence.project_id,
      });
      toast.success("Sentence deleted successfully");
      navigate({
        to: "/sentence-projects/$projectId",
        params: { projectId: sentence.project_id },
        search: {},
      });
    } catch (error) {
      console.error("Failed to delete sentence:", error);
      toast.error("Failed to delete sentence");
    }
  };

  // Parse dialogs for display
  const parsedDialogs = useMemo(() => {
    try {
      return (sentence.dialogs || []) as DialogData[];
    } catch {
      return [];
    }
  }, [sentence.dialogs]);

  // (No-op: wf_identifier parsing handled inside editors now)

  return (
    <div className={cn("relative", className)}>
      <div className="flex flex-col space-y-6">
        {/* Header with title and controls */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3 flex-1">
            {isEditingTitle ? (
              <input
                ref={titleInputRef}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => {
                  handleSaveTitle();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSaveTitle();
                  } else if (e.key === "Escape") {
                    setTitle(sentence.title);
                    setIsEditingTitle(false);
                  }
                }}
                className={cn(
                  titleClassName,
                  isArabicTitle ? "text-right text-2xl" : "text-left"
                )}
                dir={isArabicTitle ? "rtl" : undefined}
                placeholder="Enter sentence title..."
                title="The main title of this sentence. Click to edit."
              />
            ) : (
              <h1
                className={cn(
                  titleClassName,
                  isArabicTitle ? "text-right text-2xl" : "text-left"
                )}
                dir={isArabicTitle ? "rtl" : undefined}
                onClick={() => setIsEditingTitle(true)}
                title="The main title of this sentence. Click to edit."
              >
                {title || "Untitled Sentence"}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Flag dropdown */}
            <DropdownMenu onOpenChange={(o) => !o && setFlagSearch("")}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={isUpdatingFlag}
                >
                  <Flag className="h-4 w-4 mr-2" />
                  {selectedFlag?.name ?? "Select Flag"}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="p-2">
                  <Input
                    placeholder="Search flags..."
                    value={flagSearch}
                    onChange={(e) => setFlagSearch(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <DropdownMenuSeparator />
                {selectedFlag && (
                  <>
                    <DropdownMenuItem
                      onSelect={() => handleFlagChange(null)}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear flag
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredFlags.defaults.length > 0 && (
                  <>
                    <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                      Predefined Flags
                    </DropdownMenuLabel>
                    {filteredFlags.defaults.map((flag) => (
                      <DropdownMenuItem
                        key={flag.id}
                        onSelect={() => handleFlagChange(flag.id)}
                        className="flex items-center justify-between"
                      >
                        {flag.name}
                        {selectedFlag?.id === flag.id && (
                          <Check className="h-4 w-4" />
                        )}
                      </DropdownMenuItem>
                    ))}
                    {filteredFlags.customs.length > 0 && (
                      <DropdownMenuSeparator />
                    )}
                  </>
                )}
                {filteredFlags.customs.length > 0 && (
                  <>
                    <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                      Custom Flags
                    </DropdownMenuLabel>
                    {filteredFlags.customs.map((flag) => (
                      <DropdownMenuItem
                        key={flag.id}
                        onSelect={() => handleFlagChange(flag.id)}
                        className="flex items-center justify-between"
                      >
                        {flag.name}
                        {selectedFlag?.id === flag.id && (
                          <Check className="h-4 w-4" />
                        )}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Dialogs button */}
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => setShowDialogsModal(true)}
            >
              <Eye className="h-4 w-4 mr-2" />
              Dialogs
              {parsedDialogs.length > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">
                  {parsedDialogs.length}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Sentence Words */}
        <SentenceWordsEditor
          sentenceId={sentenceId}
          words={(sentence.words as Word[]) || []}
          projectId={sentence.project_id}
        />

        {/* Linked Concepts (Read-only) */}
        <Card>
          <CardHeader>
            <CardTitle
              className="flex items-center gap-2 cursor-help"
              title="Concepts that are linked to this sentence using UUID. This data is read-only and comes from the import process."
            >
              <BookOpen className="h-5 w-5" />
              Linked Concepts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sentence.linked_concepts && sentence.linked_concepts.length > 0 ? (
              <div className="space-y-2">
                {sentence.linked_concepts.map((lc) => (
                  <div
                    key={`${lc.concept_id}-${lc.title}`}
                    className="flex items-center justify-between p-2 border rounded bg-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        {lc.title || "Untitled Concept"}
                      </div>
                      {lc.subtitle && (
                        <div className="text-xs text-muted-foreground truncate">
                          {lc.subtitle}
                        </div>
                      )}
                    </div>
                    <Badge variant="outline" className="ml-2 shrink-0">
                      freq: {lc.frequency}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-4">
                <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No linked concepts found.</p>
                <p className="text-xs mt-1">
                  This data is read-only and comes from the import process.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Linked Topics (Read-only) */}
        <Card>
          <CardHeader>
            <CardTitle
              className="flex items-center gap-2 cursor-help"
              title="Topics that are associated with this sentence. This data is read-only and comes from the import process."
            >
              <Hash className="h-5 w-5" />
              Linked topics
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Array.isArray(sentence.linked_topics) &&
            sentence.linked_topics.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {sentence.linked_topics.map((topic, idx) => (
                  <Badge
                    key={`${topic}-${idx}`}
                    variant="secondary"
                    className="text-xs"
                  >
                    {topic}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-4">
                <Hash className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No linked topics.</p>
                <p className="text-xs">This data is read-only.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* English Variations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div
                className="flex items-center gap-2 cursor-help"
                title="Different English translations or variations of this sentence. You can add, edit, or remove variations."
              >
                <Languages className="h-5 w-5" />
                English Variations
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEnglishInput("");
                  setShowAddEnglish(true);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Variation
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {englishVariations.map((variation, index) => (
                <div key={index} className="p-3 border rounded-md bg-muted/50">
                  <div className="flex items-center justify-between">
                    <p className="text-sm flex-1">{variation}</p>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEnglishInput(variation);
                          setShowEditEnglish({ index, value: variation });
                        }}
                      >
                        <Edit3 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const next = englishVariations.filter(
                            (_, i) => i !== index
                          );
                          try {
                            await updateEnglishAsync({
                              id: sentenceId,
                              data: { english_variations: next },
                            });
                            setEnglishVariations(next);
                            toast.success("Variation deleted");
                          } catch {
                            toast.error("Failed to update variations");
                          }
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {englishVariations.length === 0 && (
                <div className="text-center text-muted-foreground py-4">
                  <Languages className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No English variations yet.</p>
                  <p className="text-xs">
                    Click "Add Variation" to create one.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Arabic Variations */}

        <ArabicVariationsEditor
          sentenceId={sentenceId}
          variations={(sentence.arabic_variations as Word[][]) || []}
          projectId={sentence.project_id}
        />

        {/* External ID + Delete */}
        <div className="mt-1 pt-4 border-t flex items-center justify-between">
          {sentence.external_id ? (
            <Badge variant="outline" className="text-xs">
              <Hash className="h-3 w-3 mr-1" /> External ID:{" "}
              {sentence.external_id}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              <Hash className="h-3 w-3 mr-1" /> External ID: None
            </Badge>
          )}
          <Button
            variant="destructive"
            className="bg-black hover:bg-gray-800 text-white"
            onClick={() => setShowDeleteConfirmDialog(true)}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <LoadingSpinner size="sm" className="mr-2" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Delete Sentence
          </Button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Are you absolutely sure?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete the
              sentence and all of its data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirmDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                handleDeleteSentence();
              }}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <LoadingSpinner size="sm" className="mr-2" />
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Unsaved Changes Blocker Dialog */}
      <Dialog
        open={status === "blocked"}
        onOpenChange={(isOpen) => !isOpen && reset?.()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsaved Changes</DialogTitle>
            <DialogDescription>
              You are editing the title. Leave without saving?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={reset}>
              Stay
            </Button>
            <Button onClick={proceed}>Leave</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditEnglishVariationDialog
        open={showAddEnglish}
        initialValue={englishInput}
        loading={isUpdatingEnglish}
        title="Add English Variation"
        onCancel={() => setShowAddEnglish(false)}
        onSave={async (value) => {
          if (!value) return;
          const next = [...englishVariations, value];
          try {
            await updateEnglishAsync({
              id: sentenceId,
              data: { english_variations: next },
            });
            setEnglishVariations(next);
            setShowAddEnglish(false);
            setEnglishInput("");
            toast.success("Variation added");
          } catch {
            toast.error("Failed to update variations");
          }
        }}
      />

      <EditEnglishVariationDialog
        open={!!showEditEnglish}
        initialValue={showEditEnglish?.value || ""}
        loading={isUpdatingEnglish}
        onCancel={() => setShowEditEnglish(null)}
        onSave={async (value) => {
          if (!showEditEnglish) return;
          if (!value) return;
          const next = englishVariations.map((v, i) =>
            i === showEditEnglish.index ? value : v
          );
          try {
            await updateEnglishAsync({
              id: sentenceId,
              data: { english_variations: next },
            });
            setEnglishVariations(next);
            setShowEditEnglish(null);
            toast.success("Variation updated");
          } catch {
            toast.error("Failed to update variations");
          }
        }}
      />

      {/* Dialogs Modal */}
      <Dialog open={showDialogsModal} onOpenChange={setShowDialogsModal}>
        <DialogContent className="min-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Dialogs
            </DialogTitle>
          </DialogHeader>
          <div dir="rtl" className="space-y-4 text-right mt-4">
            {parsedDialogs.map((dialog, index) => (
              <div key={index} className="p-4 border rounded-md bg-muted/50">
                <div className="mb-3 flex items-center justify-end gap-2">
                  <Badge variant="outline" className="text-xs">
                    Dialog {index + 1}
                  </Badge>
                  {dialog.identifier && (
                    <span className="text-xs text-muted-foreground"></span>
                  )}
                </div>
                <div className="space-y-2">
                  {dialog.messages?.map((message, msgIndex) => (
                    <div
                      key={msgIndex}
                      className="p-2 border rounded bg-background"
                    >
                      <div className="flex flex-row-reverse items-start justify-between w-full">
                        <Badge variant="secondary" className="text-sm shrink-0">
                          {message.speaker}
                        </Badge>
                        <span className="text-base text-right flex-1 mr-2">
                          {message.message}
                        </span>
                      </div>
                      {message.identifier && (
                        <span className="text-xs text-muted-foreground"></span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {parsedDialogs.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                <Eye className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No dialogs available.</p>
                <p className="text-xs">
                  This data comes from the import process.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setShowDialogsModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
