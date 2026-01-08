import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog";
import { Button } from "./button";
import { Input } from "./input";
import { ScrollArea } from "./scroll-area";
import { useState, useMemo, useEffect } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { Spinner } from "@/components/Library/Spinner";
import { ErrorState } from "./ErrorState";
import { DeleteConfirmDialog } from "./confirm-dialog";
import { z } from "zod";
import {
  usePhraseFlags,
  useCreatePhraseFlag,
  useUpdatePhraseFlag,
  useDeletePhraseFlag,
} from "@/hooks/phraseFlags";
import { toast } from "sonner";

// validation schema
const phraseFlagSchema = z.object({
  name: z
    .string()
    .min(1, "Flag name cannot be empty.")
    .max(50, "Name must be less than 50 characters"),
});

// Optional default flags that shouldn't be editable
const DEFAULT_FLAGS = ["IN PROGRESS", "CHECK", "DONE"];

interface ManagePhraseFlagsModalProps {
  open: boolean;
  projectId: string;
  onOpenChange: (open: boolean) => void;
}

export function ManagePhraseFlagsModal({
  open,
  projectId,
  onOpenChange,
}: ManagePhraseFlagsModalProps) {
  const [newFlagName, setNewFlagName] = useState("");
  const [editingFlagId, setEditingFlagId] = useState<string | null>(null);
  const [editingFlagName, setEditingFlagName] = useState("");
  const [deletingFlagId, setDeletingFlagId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{
    create?: string;
    edit?: string;
  }>({});
  const [flagSearch, setFlagSearch] = useState("");

  const {
    data: flagsResponse,
    isLoading,
    isError,
    error,
  } = usePhraseFlags(projectId);

  // Mutations
  const {
    mutateAsync: createFlagAsync,
    isPending: isCreatingFlag,
    isSuccess: isCreateFlagSuccess,
    isError: isCreateFlagError,
    error: createFlagError,
  } = useCreatePhraseFlag();

  const {
    mutateAsync: updateFlagAsync,
    isPending: isUpdatingFlag,
    isSuccess: isUpdateFlagSuccess,
    isError: isUpdateFlagError,
    error: updateFlagError,
  } = useUpdatePhraseFlag();

  const {
    mutateAsync: deleteFlagAsync,
    isPending: isDeletingFlag,
    isSuccess: isDeleteFlagSuccess,
    isError: isDeleteFlagError,
    error: deleteFlagError,
  } = useDeletePhraseFlag();

  const handleClose = () => {
    if (!isCreatingFlag) {
      onOpenChange(false);
      setNewFlagName("");
      setEditingFlagId(null);
      setEditingFlagName("");
      setFormErrors({});
      setFlagSearch("");
    }
  };

  const handleCreateFlag = async () => {
    const trimmedName = newFlagName.trim();
    const validationResult = phraseFlagSchema.safeParse({ name: trimmedName });
    if (!validationResult.success) {
      setFormErrors({ create: validationResult.error.errors[0].message });
      return;
    }

    if (
      flagsResponse?.data.some(
        (flag) => flag.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setFormErrors({ create: "A flag with this name already exists." });
      return;
    }
    try {
      await createFlagAsync({ name: trimmedName, project_id: projectId });
      setNewFlagName("");
    } catch {
      toast.error("Failed to create flag.");
    }
  };

  const handleStartEdit = (flag: { id: string; name: string }) => {
    setEditingFlagId(flag.id);
    setEditingFlagName(flag.name);
    setFormErrors({});
  };

  const handleCancelEdit = () => {
    setEditingFlagId(null);
    setEditingFlagName("");
    setFormErrors({});
  };

  const handleUpdateFlag = async () => {
    if (!editingFlagId) return;
    const trimmedName = editingFlagName.trim();
    const validationResult = phraseFlagSchema.safeParse({ name: trimmedName });
    if (!validationResult.success) {
      setFormErrors({ edit: validationResult.error.errors[0].message });
      return;
    }
    if (
      flagsResponse?.data.some(
        (flag) =>
          flag.id !== editingFlagId &&
          flag.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setFormErrors({ edit: "A flag with this name already exists." });
      return;
    }
    try {
      await updateFlagAsync({ id: editingFlagId, name: trimmedName });
      setEditingFlagId(null);
      setEditingFlagName("");
    } catch {
      toast.error("Failed to update flag.");
    }
  };

  const handleDeleteFlag = async (flagId: string) => {
    try {
      await deleteFlagAsync({ flagId, projectId });
      setDeletingFlagId(null);
    } catch {
      toast.error("Failed to delete flag.");
    }
  };

  const flagToDelete = flagsResponse?.data.find((f) => f.id === deletingFlagId);

  // Filter out default flags and sort remaining custom flags
  const sortedFlags = useMemo(() => {
    if (!flagsResponse?.data) return [];
    return [...flagsResponse.data]
      .filter((flag) => !DEFAULT_FLAGS.includes(flag.name))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [flagsResponse?.data]);

  const filteredFlags = useMemo(() => {
    return sortedFlags.filter((flag) =>
      flag.name.toLowerCase().includes(flagSearch.toLowerCase())
    );
  }, [sortedFlags, flagSearch]);

  // Error toasts
  useEffect(() => {
    if (isCreateFlagError && createFlagError) {
      toast.error(createFlagError?.message || "Failed to create flag.");
    }
  }, [isCreateFlagError, createFlagError]);

  useEffect(() => {
    if (isUpdateFlagError && updateFlagError) {
      toast.error(updateFlagError?.message || "Failed to update flag.");
    }
  }, [isUpdateFlagError, updateFlagError]);

  useEffect(() => {
    if (isDeleteFlagError && deleteFlagError) {
      toast.error(deleteFlagError?.message || "Failed to delete flag.");
    }
  }, [isDeleteFlagError, deleteFlagError]);

  // Success toasts
  useEffect(() => {
    if (isCreateFlagSuccess) toast.success("Flag created successfully.");
  }, [isCreateFlagSuccess]);

  useEffect(() => {
    if (isUpdateFlagSuccess) toast.success("Flag updated successfully.");
  }, [isUpdateFlagSuccess]);

  useEffect(() => {
    if (isDeleteFlagSuccess) toast.success("Flag deleted successfully.");
  }, [isDeleteFlagSuccess]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Phrase Flags</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <div className="flex gap-2">
                <Input
                  placeholder="New flag name"
                  value={newFlagName}
                  onChange={(e) => {
                    setNewFlagName(e.target.value);
                    if (formErrors.create)
                      setFormErrors((prev) => ({ ...prev, create: undefined }));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateFlag()}
                  disabled={isCreatingFlag}
                />
                <Button onClick={handleCreateFlag} disabled={isCreatingFlag}>
                  {isCreatingFlag ? <Spinner /> : "Create"}
                </Button>
              </div>
              {formErrors.create && (
                <p className="text-sm text-red-500 px-1 pt-1">
                  {formErrors.create}
                </p>
              )}
            </div>

            {isCreateFlagError && (
              <ErrorState error={createFlagError as Error} />
            )}

            <Input
              placeholder="Search custom flags..."
              value={flagSearch}
              onChange={(e) => setFlagSearch(e.target.value)}
              className="h-9 mt-4"
            />

            <ScrollArea className="h-72">
              <div className="space-y-2">
                {isLoading ? (
                  <div className="flex justify-center pt-10">
                    <Spinner />
                  </div>
                ) : isError ? (
                  <ErrorState error={error} />
                ) : filteredFlags.length > 0 ? (
                  filteredFlags.map((flag) => (
                    <div
                      key={flag.id}
                      className="flex items-center justify-between p-2 border rounded-md"
                    >
                      {editingFlagId === flag.id ? (
                        <div className="flex-grow">
                          <div className="flex-grow flex gap-2 items-center">
                            <Input
                              value={editingFlagName}
                              onChange={(e) => {
                                setEditingFlagName(e.target.value);
                                if (formErrors.edit)
                                  setFormErrors((prev) => ({
                                    ...prev,
                                    edit: undefined,
                                  }));
                              }}
                              onKeyDown={(e) =>
                                e.key === "Enter" && handleUpdateFlag()
                              }
                              disabled={isUpdatingFlag}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleUpdateFlag}
                              disabled={isUpdatingFlag}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleCancelEdit}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          {formErrors.edit && (
                            <p className="text-sm text-red-500 px-1 pt-1">
                              {formErrors.edit}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <span className="flex-grow">{flag.name}</span>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStartEdit(flag)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingFlagId(flag.id)}
                              disabled={
                                isDeletingFlag && deletingFlagId === flag.id
                              }
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground pt-10">
                    {flagSearch ? (
                      <>
                        <h3 className="text-lg font-semibold">
                          No Custom Flags Found
                        </h3>
                        <p className="text-sm">
                          Your search for "{flagSearch}" did not match any
                          custom flags.
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold">
                          No Custom Flags Created Yet
                        </h3>
                        <p className="text-sm">
                          Create your first phrase flag to get started.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
      {flagToDelete && (
        <DeleteConfirmDialog
          open={!!deletingFlagId}
          onOpenChange={(isOpen) => !isOpen && setDeletingFlagId(null)}
          onConfirm={() => deletingFlagId && handleDeleteFlag(deletingFlagId)}
          loading={isDeletingFlag}
          description={`Are you sure you want to delete the "${flagToDelete.name}" phrase flag? This action cannot be undone.`}
        />
      )}
    </>
  );
}
