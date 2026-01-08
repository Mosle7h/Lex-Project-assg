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
  usePhraseGroups,
  useCreatePhraseGroup,
  useUpdatePhraseGroup,
  useDeletePhraseGroup,
} from "@/hooks/phraseGroups";
import { toast } from "sonner";

const phraseGroupSchema = z.object({
  name: z
    .string()
    .min(1, "Group name cannot be empty.")
    .max(50, "Name must be less than 50 characters"),
});

interface ManagePhraseGroupsModalProps {
  open: boolean;
  projectId: string;
  onOpenChange: (open: boolean) => void;
}

export function ManagePhraseGroupsModal({
  open,
  projectId,
  onOpenChange,
}: ManagePhraseGroupsModalProps) {
  const [newGroupName, setNewGroupName] = useState("");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState("");
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{
    create?: string;
    edit?: string;
  }>({});
  const [groupSearch, setGroupSearch] = useState("");

  const { data, isLoading, isError, error } = usePhraseGroups(projectId);

  const {
    mutateAsync: createGroupAsync,
    isPending: isCreatingGroup,
    isSuccess: isCreateGroupSuccess,
    isError: isCreateGroupError,
    error: createGroupError,
  } = useCreatePhraseGroup();

  const {
    mutateAsync: updateGroupAsync,
    isPending: isUpdatingGroup,
    isSuccess: isUpdateGroupSuccess,
    isError: isUpdateGroupError,
    error: updateGroupError,
  } = useUpdatePhraseGroup();

  const {
    mutateAsync: deleteGroupAsync,
    isPending: isDeletingGroup,
    isSuccess: isDeleteGroupSuccess,
    isError: isDeleteGroupError,
    error: deleteGroupError,
  } = useDeletePhraseGroup();

  const handleClose = () => {
    if (!isCreatingGroup) {
      onOpenChange(false);
      setNewGroupName("");
      setEditingGroupId(null);
      setEditingGroupName("");
      setFormErrors({});
      setGroupSearch("");
    }
  };

  const handleCreateGroup = async () => {
    const trimmedName = newGroupName.trim();
    const validation = phraseGroupSchema.safeParse({ name: trimmedName });
    if (!validation.success) {
      setFormErrors({ create: validation.error.errors[0].message });
      return;
    }
    if (
      data?.data.some((g) => g.name.toLowerCase() === trimmedName.toLowerCase())
    ) {
      setFormErrors({ create: "A group with this name already exists." });
      return;
    }
    try {
      await createGroupAsync({ name: trimmedName, project_id: projectId });
      setNewGroupName("");
    } catch {
      toast.error("Failed to create group.");
    }
  };

  const handleStartEdit = (group: { id: string; name: string }) => {
    setEditingGroupId(group.id);
    setEditingGroupName(group.name);
    setFormErrors({});
  };

  const handleCancelEdit = () => {
    setEditingGroupId(null);
    setEditingGroupName("");
    setFormErrors({});
  };

  const handleUpdateGroup = async () => {
    if (!editingGroupId) return;
    const trimmedName = editingGroupName.trim();
    const validation = phraseGroupSchema.safeParse({ name: trimmedName });
    if (!validation.success) {
      setFormErrors({ edit: validation.error.errors[0].message });
      return;
    }
    if (
      data?.data.some(
        (g) =>
          g.id !== editingGroupId &&
          g.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setFormErrors({ edit: "A group with this name already exists." });
      return;
    }
    try {
      await updateGroupAsync({ id: editingGroupId, name: trimmedName });
      setEditingGroupId(null);
      setEditingGroupName("");
    } catch {
      toast.error("Failed to update group.");
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      await deleteGroupAsync({ groupId, projectId });
      setDeletingGroupId(null);
    } catch {
      toast.error("Failed to delete group.");
    }
  };

  const groupToDelete = data?.data.find((g) => g.id === deletingGroupId);

  const sortedGroups = useMemo(() => {
    if (!data?.data) return [];
    return [...data.data].sort((a, b) => a.order_index - b.order_index);
  }, [data?.data]);

  const filteredGroups = useMemo(() => {
    return sortedGroups.filter((group) =>
      group.name.toLowerCase().includes(groupSearch.toLowerCase())
    );
  }, [sortedGroups, groupSearch]);

  useEffect(() => {
    if (isCreateGroupError && createGroupError) {
      toast.error(createGroupError?.message || "Failed to create group.");
    }
  }, [isCreateGroupError, createGroupError]);

  useEffect(() => {
    if (isUpdateGroupError && updateGroupError) {
      toast.error(updateGroupError?.message || "Failed to update group.");
    }
  }, [isUpdateGroupError, updateGroupError]);

  useEffect(() => {
    if (isDeleteGroupError && deleteGroupError) {
      toast.error(deleteGroupError?.message || "Failed to delete group.");
    }
  }, [isDeleteGroupError, deleteGroupError]);

  useEffect(() => {
    if (isCreateGroupSuccess) toast.success("Group created successfully.");
  }, [isCreateGroupSuccess]);
  useEffect(() => {
    if (isUpdateGroupSuccess) toast.success("Group updated successfully.");
  }, [isUpdateGroupSuccess]);
  useEffect(() => {
    if (isDeleteGroupSuccess) toast.success("Group deleted successfully.");
  }, [isDeleteGroupSuccess]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Phrase Groups</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <div className="flex gap-2">
                <Input
                  placeholder="New group name"
                  value={newGroupName}
                  onChange={(e) => {
                    setNewGroupName(e.target.value);
                    if (formErrors.create)
                      setFormErrors((p) => ({ ...p, create: undefined }));
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateGroup()}
                  disabled={isCreatingGroup}
                />
                <Button onClick={handleCreateGroup} disabled={isCreatingGroup}>
                  {isCreatingGroup ? <Spinner /> : "Create"}
                </Button>
              </div>
              {formErrors.create && (
                <p className="text-sm text-red-500 px-1 pt-1">
                  {formErrors.create}
                </p>
              )}
            </div>

            {isError && <ErrorState error={error} />}

            <Input
              placeholder="Search existing groups..."
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              className="h-9 mt-4"
            />

            <ScrollArea className="h-72">
              <div className="space-y-2">
                {isLoading ? (
                  <div className="flex justify-center pt-10">
                    <Spinner />
                  </div>
                ) : filteredGroups.length > 0 ? (
                  filteredGroups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center justify-between p-2 border rounded-md"
                    >
                      {editingGroupId === group.id ? (
                        <div className="flex-grow">
                          <div className="flex-grow flex gap-2 items-center">
                            <Input
                              value={editingGroupName}
                              onChange={(e) => {
                                setEditingGroupName(e.target.value);
                                if (formErrors.edit)
                                  setFormErrors((p) => ({
                                    ...p,
                                    edit: undefined,
                                  }));
                              }}
                              onKeyDown={(e) =>
                                e.key === "Enter" && handleUpdateGroup()
                              }
                              disabled={isUpdatingGroup}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleUpdateGroup}
                              disabled={isUpdatingGroup}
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
                          <span className="flex-grow">{group.name}</span>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStartEdit(group)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingGroupId(group.id)}
                              disabled={
                                isDeletingGroup && deletingGroupId === group.id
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
                    {groupSearch ? (
                      <>
                        <h3 className="text-lg font-semibold">
                          No Groups Found
                        </h3>
                        <p className="text-sm">
                          Your search for "{groupSearch}" did not match any
                          groups.
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold">
                          No Groups Created Yet
                        </h3>
                        <p className="text-sm">
                          Create your first phrase group to get started.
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
      {groupToDelete && (
        <DeleteConfirmDialog
          open={!!deletingGroupId}
          onOpenChange={(isOpen) => !isOpen && setDeletingGroupId(null)}
          onConfirm={() =>
            deletingGroupId && handleDeleteGroup(deletingGroupId)
          }
          loading={isDeletingGroup}
          description={`Are you sure you want to delete the "${groupToDelete.name}" phrase group? This action cannot be undone.`}
        />
      )}
    </>
  );
}
