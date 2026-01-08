import React, { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PhraseGroupRead } from "@/types/api";

interface CreatePhraseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { gloss: string; groupId: string | null }) => Promise<void>;
  groups: PhraseGroupRead[];
  isLoading?: boolean;
  initialGroupId?: string | "ungrouped" | null;
}

export const CreatePhraseModal: React.FC<CreatePhraseModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  groups,
  isLoading = false,
  initialGroupId = null,
}) => {
  const [formData, setFormData] = useState({
    gloss: "",
    groupId: initialGroupId,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (isOpen) {
      setFormData({
        gloss: "",
        groupId: initialGroupId === "ungrouped" ? null : initialGroupId,
      });
      setErrors({});
    }
  }, [isOpen, initialGroupId]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.gloss.trim()) {
      newErrors.gloss = "Phrase gloss is required";
    } else if (formData.gloss.trim().length < 2) {
      newErrors.gloss = "Phrase gloss must be at least 2 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      await onSubmit({
        gloss: formData.gloss.trim(),
        groupId: formData.groupId || null,
      });
      onClose();
    } catch (error) {
      // Parent handles error
      console.error("Failed to create phrase:", error);
    }
  };

  const handleInputChange = (
    field: keyof typeof formData,
    value: string | null
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as string])
      setErrors((p) => ({ ...p, [field as string]: "" }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Phrase
          </DialogTitle>
          <DialogDescription>
            Add a phrase to this project. You can assign it to a group now or
            later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gloss */}
          <div className="space-y-2">
            <Label htmlFor="phrase-gloss">
              Gloss <span className="text-red-500">*</span>
            </Label>
            <Input
              id="phrase-gloss"
              placeholder="Enter phrase gloss..."
              value={formData.gloss}
              onChange={(e) => handleInputChange("gloss", e.target.value)}
              className={errors.gloss ? "border-red-500" : ""}
              disabled={isLoading}
            />
            {errors.gloss && (
              <p className="text-sm text-red-500">{errors.gloss}</p>
            )}
          </div>

          {/* Group Selection */}
          <div className="space-y-2">
            <Label htmlFor="phrase-group">Phrase Group</Label>
            <Select
              value={formData.groupId || ""}
              onValueChange={(value) =>
                handleInputChange("groupId", value === "" ? "" : value)
              }
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a group (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null!}>No Group (Ungrouped)</SelectItem>
                {groups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Phrase
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
