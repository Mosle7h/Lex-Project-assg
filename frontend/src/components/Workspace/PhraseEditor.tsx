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
import { Flag, ChevronDown, LayoutGrid, Trash2, Check } from "lucide-react";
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
import type {
  PhraseGroupRead,
  PhraseFlagRead,
  LanguagePhraseRead,
} from "@/types/api";
import { useNavigate, useBlocker } from "@tanstack/react-router";
import {
  useUpdateLanguagePhraseContent,
  useDeleteLanguagePhrase,
  useUpdateLanguagePhraseGroup,
  useUpdateLanguagePhraseFlag,
} from "@/hooks/languagePhrases";
import LinkedWords from "@/components/Workspace/LinkedWords";

interface PhraseEditorProps {
  phraseId: string;
  phrase: LanguagePhraseRead;
  className?: string;
  groups: PhraseGroupRead[];
  flags: PhraseFlagRead[];
  setSelectedGroupId: (groupId: string | null) => void;
}

const glossClassName =
  "text-lg md:text-2xl font-bold cursor-pointer hover:bg-accent/50 rounded px-2 py-1 transition-colors truncate max-w-xl";

export const PhraseEditorComponent: React.FC<PhraseEditorProps> = ({
  phraseId,
  phrase,
  groups,
  flags,
  setSelectedGroupId,
}) => {
  const navigate = useNavigate();
  const [gloss, setGloss] = useState(phrase.gloss);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [isEditingGloss, setIsEditingGloss] = useState(false);
  const glossInputRef = useRef<HTMLInputElement>(null);

  const { mutateAsync: saveContentAsync } = useUpdateLanguagePhraseContent();
  const { mutateAsync: deletePhraseAsync, isPending: isDeleting } =
    useDeleteLanguagePhrase();
  const { mutateAsync: updateGroupAsync, isPending: isUpdatingGroup } =
    useUpdateLanguagePhraseGroup();
  const { mutateAsync: updateFlagAsync, isPending: isUpdatingFlag } =
    useUpdateLanguagePhraseFlag();

  const [groupSearch, setGroupSearch] = useState("");
  const [flagSearch, setFlagSearch] = useState("");

  const [currentGroupId, setCurrentGroupId] = useState<string | null>(
    phrase.group_id ?? null
  );
  const [currentFlagId, setCurrentFlagId] = useState<string | null>(
    phrase.flag_id ?? null
  );

  useEffect(() => {
    setCurrentGroupId(phrase.group_id ?? null);
  }, [phrase.group_id]);
  useEffect(() => {
    setCurrentFlagId(phrase.flag_id ?? null);
  }, [phrase.flag_id]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === currentGroupId) ?? null,
    [groups, currentGroupId]
  );
  const selectedFlag = useMemo(
    () => flags.find((f) => f.id === currentFlagId) ?? null,
    [flags, currentFlagId]
  );

  const sortedGroups = useMemo(
    () => [...groups].sort((a, b) => a.name.localeCompare(b.name)),
    [groups]
  );
  const filteredGroups = useMemo(
    () =>
      sortedGroups.filter((g) =>
        g.name.toLowerCase().includes(groupSearch.toLowerCase())
      ),
    [sortedGroups, groupSearch]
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

  const lastSavedGlossRef = useRef<string>(phrase.gloss);
  const handleSave = useCallback(async () => {
    const next = gloss?.trim() === "" ? "Untitled Phrase" : gloss;
    if (next === lastSavedGlossRef.current) return;
    try {
      await saveContentAsync({
        phraseId,
        data: { gloss: next },
      });
      lastSavedGlossRef.current = next;
      if (next !== gloss) setGloss(next);
    } catch (e) {
      console.error(e);
    }
  }, [gloss, phraseId, saveContentAsync]);

  // Reset local state when phrase changes
  useEffect(() => {
    setGloss(phrase.gloss);
    lastSavedGlossRef.current = phrase.gloss;
  }, [phraseId, phrase.gloss]);

  // Unsaved navigation blocker
  const { proceed, reset, status } = useBlocker({
    // Only block if input is currently being edited (unsaved change possible)
    shouldBlockFn: () => isEditingGloss,
    withResolver: true,
    enableBeforeUnload: () => isEditingGloss,
  });

  // Focus when editing starts
  useEffect(() => {
    if (isEditingGloss && glossInputRef.current) glossInputRef.current.focus();
  }, [isEditingGloss]);

  const handleGroupChange = async (groupId: string | null) => {
    try {
      await updateGroupAsync({ phraseId, data: { group_id: groupId } });
      setSelectedGroupId(groupId ?? "ungrouped");
      setCurrentGroupId(groupId);
    } catch (e) {
      toast.error("Failed to update group.");
      console.error(e);
    }
  };

  const handleFlagChange = async (flagId: string | null) => {
    try {
      await updateFlagAsync({ phraseId, data: { flag_id: flagId } });
      setCurrentFlagId(flagId);
    } catch (e) {
      toast.error("Failed to update flag.");
      console.error(e);
    }
  };

  return (
    <div className={cn("relative")}>
      <div className="flex flex-col space-y-4">
        {/* Title/controls */}
        <div className="flex justify-between">
          <div className="flex items-center gap-3">
            {isEditingGloss ? (
              <input
                ref={glossInputRef}
                value={gloss}
                onChange={(e) => setGloss(e.target.value)}
                onBlur={() => {
                  handleSave();
                  setIsEditingGloss(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSave();
                    setIsEditingGloss(false);
                  }
                }}
                className={glossClassName}
                placeholder="Enter gloss..."
              />
            ) : (
              <h1
                className={glossClassName}
                onClick={() => setIsEditingGloss(true)}
              >
                {gloss || "Untitled Phrase"}
              </h1>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Group dropdown */}
            <DropdownMenu onOpenChange={(o) => !o && setGroupSearch("")}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={isUpdatingGroup}
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  {selectedGroup ? selectedGroup.name : "Select Group"}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <div className="p-2">
                  <Input
                    placeholder="Search groups..."
                    value={groupSearch}
                    onChange={(e) => setGroupSearch(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <DropdownMenuSeparator />
                {selectedGroup && (
                  <>
                    <DropdownMenuItem
                      key="clear-group"
                      onSelect={() => {
                        setGroupSearch("");
                        handleGroupChange(null);
                      }}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear group
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredGroups.length === 0 && (
                  <DropdownMenuItem disabled className="justify-center">
                    No groups found.
                  </DropdownMenuItem>
                )}
                {[...filteredGroups]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((group) => (
                    <DropdownMenuItem
                      key={group.id}
                      onSelect={() => {
                        setGroupSearch("");
                        handleGroupChange(group.id);
                      }}
                      className="flex items-center justify-between"
                    >
                      {group.name}
                      {selectedGroup?.id === group.id && (
                        <Check className="h-4 w-4" />
                      )}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>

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
                      key="clear-flag"
                      onSelect={() => {
                        setFlagSearch("");
                        handleFlagChange(null);
                      }}
                      className="flex items-center justify-between text-red-600"
                    >
                      Clear flag
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {filteredFlags.defaults.length +
                  filteredFlags.customs.length ===
                  0 &&
                  flagSearch.trim() !== "" && (
                    <DropdownMenuItem disabled className="justify-center">
                      No flags found.
                    </DropdownMenuItem>
                  )}
                {(() => {
                  const { defaults, customs } = filteredFlags;
                  return (
                    <>
                      {defaults.length > 0 && (
                        <>
                          <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                            Predefined Flags
                          </DropdownMenuLabel>
                          {defaults.map((flag) => (
                            <DropdownMenuItem
                              key={flag.id}
                              onSelect={() => {
                                setFlagSearch("");
                                handleFlagChange(flag.id);
                              }}
                              className="flex items-center justify-between"
                            >
                              {flag.name}
                              {selectedFlag?.id === flag.id && (
                                <Check className="h-4 w-4" />
                              )}
                            </DropdownMenuItem>
                          ))}
                          {customs.length > 0 && <DropdownMenuSeparator />}
                        </>
                      )}
                      {customs.length > 0 && (
                        <>
                          <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">
                            Custom Flags
                          </DropdownMenuLabel>
                          {customs.map((flag) => (
                            <DropdownMenuItem
                              key={flag.id}
                              onSelect={() => {
                                setFlagSearch("");
                                handleFlagChange(flag.id);
                              }}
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
                    </>
                  );
                })()}
              </DropdownMenuContent>
            </DropdownMenu>

            {null}
          </div>
        </div>

        {/* Linked Words */}
        <LinkedWords
          projectType="phrase"
          phraseId={phraseId}
          initialLinkedWords={phrase.linked_words}
        />

        {/* Delete */}
        <div className="mt-1 pt-4 border-t flex justify-end">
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
            Delete Phrase
          </Button>
        </div>

        {/* Delete dialog */}
        <Dialog
          open={showDeleteConfirmDialog}
          onOpenChange={setShowDeleteConfirmDialog}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Are you absolutely sure?</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete the
                phrase.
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
                onClick={async () => {
                  try {
                    await deletePhraseAsync({
                      phraseId,
                      projectId: phrase.project_id,
                    });
                    toast.success("Phrase deleted successfully.");
                    navigate({
                      to: "/phrase-projects/$projectId",
                      params: { projectId: phrase.project_id },
                      search: {},
                    });
                  } catch {
                    toast.error("Failed to delete phrase.");
                  }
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

        {/* Unsaved blocker dialog */}
        <Dialog
          open={status === "blocked"}
          onOpenChange={(isOpen) => !isOpen && reset?.()}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Unsaved Changes</DialogTitle>
              <DialogDescription>
                You have unsaved changes. Are you sure you want to leave this
                page? Your changes will be lost.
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
      </div>
    </div>
  );
};
