import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog";
import { Button } from "./button";
import { Input } from "./input";
import { ScrollArea } from "./scroll-area";
import { useState, useMemo, useEffect } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { Spinner } from "@/components/Library/Spinner";
import { ErrorState } from "./ErrorState";
import { DeleteConfirmDialog } from "./confirm-dialog";
import { toast } from "sonner";
import {
  useDeleteFunctionLevel,
  useFunctionLevels,
  useUpdateFunctionLevel,
} from "@/hooks/functionLevels";
import { useNavigate } from "@tanstack/react-router";

interface ManageFunctionLevelsModalProps {
  open: boolean;
  projectId: string;
  onOpenChange: (open: boolean) => void;
}

export function ManageFunctionLevelsModal({
  open,
  projectId,
  onOpenChange,
}: ManageFunctionLevelsModalProps) {
  const navigate = useNavigate();
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null);
  const [editingLevelName, setEditingLevelName] = useState("");
  const [editingLevelDescription, setEditingLevelDescription] = useState("");
  const [deletingLevelId, setDeletingLevelId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [levelSearch, setLevelSearch] = useState("");

  const {
    data: levelsResponse,
    isLoading,
    isError,
    error,
  } = useFunctionLevels(projectId);

  // Update mutation
  const {
    mutateAsync: updateLevelAsync,
    isPending: isUpdatingLevel,
    isSuccess: isUpdateLevelSuccess,
    isError: isUpdateLevelError,
    error: updateLevelError,
  } = useUpdateFunctionLevel();

  // Delete mutation
  const {
    mutateAsync: deleteLevelAsync,
    isPending: isDeletingLevel,
    isSuccess: isDeleteLevelSuccess,
    isError: isDeleteLevelError,
    error: deleteLevelError,
  } = useDeleteFunctionLevel(projectId);

  const handleClose = () => {
    onOpenChange(false);
    setEditingLevelId(null);
    setEditingLevelName("");
    setFormError(undefined);
    setLevelSearch("");
  };

  const handleStartEdit = (level: {
    id: string;
    name: string;
    description?: string;
  }) => {
    setEditingLevelId(level.id);
    setEditingLevelName(level.name);
    setEditingLevelDescription(level.description || "");
    setFormError(undefined);
  };

  const handleCancelEdit = () => {
    setEditingLevelId(null);
    setEditingLevelName("");
    setEditingLevelDescription("");
    setFormError(undefined);
  };

  const handleUpdateLevel = async () => {
    if (!editingLevelId) return;
    const trimmedName = editingLevelName.trim();
    const trimmedDescription = editingLevelDescription.trim();
    if (!trimmedName) {
      setFormError("Level name cannot be empty.");
      return;
    }
    if (
      levelsResponse?.data.some(
        (level) =>
          level.id !== editingLevelId &&
          level.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setFormError("A level with this name already exists.");
      return;
    }
    try {
      await updateLevelAsync({
        id: editingLevelId,
        level_name: trimmedName,
        level_description: trimmedDescription,
      });
      setEditingLevelId(null);
      setEditingLevelName("");
      setEditingLevelDescription("");
    } catch {
      toast.error("Failed to update level.");
    }
  };

  const handleDeleteLevel = async (levelId: string) => {
    try {
      await deleteLevelAsync(levelId);
      setDeletingLevelId(null);
      navigate({
        to: "/function-projects/$projectId",
        params: { projectId },
      });
    } catch {
      toast.error("Failed to delete level.");
    }
  };

  const levelToDelete = levelsResponse?.data.find(
    (l) => l.id === deletingLevelId
  );

  const sortedLevels = useMemo(() => {
    if (!levelsResponse?.data) return [];
    return [...levelsResponse.data].sort(
      (a, b) => a.order_index - b.order_index
    );
  }, [levelsResponse?.data]);

  const filteredLevels = useMemo(() => {
    if (!sortedLevels) return [];
    return sortedLevels.filter((level) =>
      level.name.toLowerCase().includes(levelSearch.toLowerCase())
    );
  }, [sortedLevels, levelSearch]);

  // Error toasts
  useEffect(() => {
    if (isUpdateLevelError && updateLevelError) {
      toast.error(updateLevelError?.message || "Failed to update level.");
    }
  }, [isUpdateLevelError, updateLevelError]);

  useEffect(() => {
    if (isDeleteLevelError && deleteLevelError) {
      toast.error(deleteLevelError?.message || "Failed to delete level.");
    }
  }, [isDeleteLevelError, deleteLevelError]);

  // Success toasts
  useEffect(() => {
    if (isUpdateLevelSuccess) {
      toast.success("Level updated successfully.");
    }
  }, [isUpdateLevelSuccess]);

  useEffect(() => {
    if (isDeleteLevelSuccess) {
      toast.success("Level deleted successfully.");
    }
  }, [isDeleteLevelSuccess]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Function Levels</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Search levels..."
              value={levelSearch}
              onChange={(e) => setLevelSearch(e.target.value)}
              className="h-9"
            />
            <ScrollArea className="h-72">
              <div className="space-y-2">
                {isLoading ? (
                  <div className="flex justify-center pt-10">
                    <Spinner />
                  </div>
                ) : isError ? (
                  <ErrorState error={error} />
                ) : filteredLevels.length > 0 ? (
                  filteredLevels.map((level) => (
                    <div
                      key={level.id}
                      className="flex items-center justify-between p-2 border rounded-md"
                    >
                      {editingLevelId === level.id ? (
                        <div className="flex-grow">
                          <div className="flex-grow flex gap-2 items-center">
                            <Input
                              value={editingLevelName}
                              onChange={(e) => {
                                setEditingLevelName(e.target.value);
                                if (formError) setFormError(undefined);
                              }}
                              onKeyDown={(e) =>
                                e.key === "Enter" && handleUpdateLevel()
                              }
                              disabled={isUpdatingLevel}
                              placeholder="Level name"
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleUpdateLevel}
                              disabled={isUpdatingLevel}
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
                          <div className="mt-2">
                            <Input
                              value={editingLevelDescription}
                              onChange={(e) => {
                                setEditingLevelDescription(e.target.value);
                                if (formError) setFormError(undefined);
                              }}
                              onKeyDown={(e) =>
                                e.key === "Enter" && handleUpdateLevel()
                              }
                              disabled={isUpdatingLevel}
                              placeholder="Level description (optional)"
                              className="text-sm"
                            />
                          </div>
                          {formError && (
                            <p className="text-sm text-red-500 px-1 pt-1">
                              {formError}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="flex-grow">
                            <span className="font-medium">{level.name}</span>
                            {level.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {level.description}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStartEdit(level)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingLevelId(level.id)}
                              disabled={
                                isDeletingLevel && deletingLevelId === level.id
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
                    {levelSearch ? (
                      <>
                        <h3 className="text-lg font-semibold">
                          No Levels Found
                        </h3>
                        <p className="text-sm">
                          Your search for "{levelSearch}" did not match any
                          levels.
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold">No Levels</h3>
                        <p className="text-sm">
                          No function levels found for this project.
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
      {levelToDelete && (
        <DeleteConfirmDialog
          open={!!deletingLevelId}
          onOpenChange={(isOpen) => !isOpen && setDeletingLevelId(null)}
          onConfirm={() =>
            deletingLevelId && handleDeleteLevel(deletingLevelId)
          }
          loading={isDeletingLevel}
          description={`Are you sure you want to delete the "${levelToDelete.name}" function level? All functions in this level will be deleted. This action cannot be undone.`}
        />
      )}
    </>
  );
}
